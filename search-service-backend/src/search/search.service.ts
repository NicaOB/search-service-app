import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { estypes } from '@elastic/elasticsearch';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service.js';
import { SitesService } from '../sites/sites.service.js';

type IndexedDocument = { ownerId: string; siteId: string; data: Record<string, unknown> };

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(private readonly sites: SitesService, private readonly elasticsearch: ElasticsearchService) {}

  async search(ownerId: string, query: string): Promise<Record<string, unknown>[]> {
    let siteIds: string[];
    try { siteIds = await this.sites.findSearchSiteIds(ownerId); }
    catch { throw new ServiceUnavailableException('No se pudo consultar el alcance de la cuenta. Volvé a intentar.'); }
    if (!siteIds.length) return [];
    const allowedSites = new Set(siteIds);
    const client = this.elasticsearch.getClient();
    let pitId: string | undefined;
    try {
      const pit = await client.openPointInTime({
        index: siteIds.map(id => `search-service-site-${id}`), keep_alive: '1m',
        ignore_unavailable: true, allow_partial_search_results: false,
      });
      pitId = pit.id;
      if (!pitId || pit._shards?.failed) throw new Error('Incomplete search context');
      const documents: Record<string, unknown>[] = [];
      let searchAfter: estypes.SortResults | undefined;
      while (true) {
        const response: estypes.SearchResponse<IndexedDocument> = await client.search<IndexedDocument>({
          pit: { id: pitId, keep_alive: '1m' }, size: 500, track_total_hits: false,
          allow_partial_search_results: false,
          sort: [{ _score: { order: 'desc' } }, { _shard_doc: 'asc' }], search_after: searchAfter,
          _source: ['ownerId', 'siteId', 'data'],
          query: { bool: {
            must: [{ match: { searchText: { query: query.trim(), operator: 'and' } } }],
            filter: [{ term: { ownerId } }, { terms: { siteId: siteIds } }],
          } },
        });
        pitId = response.pit_id || pitId;
        if (response.timed_out || response._shards.failed) throw new Error('Incomplete search results');
        if (!response.hits.hits.length) break;
        for (const hit of response.hits.hits) {
          const source = hit._source;
          if (!source || source.ownerId !== ownerId || !allowedSites.has(source.siteId) ||
              !source.data || typeof source.data !== 'object' || Array.isArray(source.data)) {
            throw new Error('Invalid search result');
          }
          documents.push(source.data);
        }
        searchAfter = response.hits.hits.at(-1)?.sort;
        if (!searchAfter?.length) throw new Error('Missing pagination cursor');
      }
      return documents;
    } catch {
      throw new ServiceUnavailableException('No se pudo completar la búsqueda. Volvé a intentar.');
    } finally {
      if (pitId) {
        await client.closePointInTime({ id: pitId }).catch(() => {
          this.logger.warn('No se pudo cerrar el contexto temporal de búsqueda; expirará automáticamente.');
        });
      }
    }
  }
}
