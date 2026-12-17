import { ConflictException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { ElasticsearchService } from './elasticsearch.service.js';
import { SnapshotsService } from '../snapshot/snapshots.service.js';
import { buildSearchText } from './search-text.js';

export const SEARCH_ALIAS_PATTERN = 'search-service-site-*';

@Injectable()
export class SnapshotIndexService {
  private readonly logger = new Logger(SnapshotIndexService.name);

  constructor(private readonly elasticsearch: ElasticsearchService, private readonly snapshots: SnapshotsService) {}

  // Invoke while the caller holds the site's crawl reservation.
  async indexLatestSuccessful(siteId: string, ownerId: string) {
    const snapshot = await this.snapshots.findLatestSuccessful(siteId, ownerId);
    if (!snapshot) return null;
    const snapshotId = String(snapshot._id);
    const client = this.elasticsearch.getClient();
    const alias = `search-service-site-${siteId}`;
    const prefix = `search-service-documents-${siteId}-`;
    const index = `${prefix}${snapshotId}-${randomBytes(4).toString('hex')}`;
    let created = false;
    let publicationAttempted = false;
    try {
      let previous: string[];
      try { previous = Object.keys(await client.indices.getAlias({ name: alias })); }
      catch (error) {
        if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 404) previous = [];
        else throw error;
      }
      if (previous.some(name => !name.startsWith(prefix))) throw new Error('Unexpected alias target');
      const documents = await this.snapshots.findDocumentsForIndexing(siteId, snapshotId);
      await client.indices.create({
        index,
        settings: { number_of_shards: 1, number_of_replicas: 0 },
        mappings: { dynamic: 'strict', properties: {
          ownerId: { type: 'keyword' }, siteId: { type: 'keyword' }, snapshotId: { type: 'keyword' },
          documentId: { type: 'keyword' }, url: { type: 'keyword', index: false, doc_values: false },
          data: { type: 'object', enabled: false }, searchText: { type: 'text', analyzer: 'standard' },
        } },
      });
      created = true;
      for (let offset = 0; offset < documents.length; offset += 500) {
        const operations = documents.slice(offset, offset + 500).flatMap(document => [
          { index: { _id: String(document._id) } },
          { ownerId, siteId, snapshotId, documentId: String(document._id), url: document.url,
            data: document.data, searchText: buildSearchText(document.data) },
        ]);
        const result = await client.bulk({ index, operations });
        if (result.errors) throw new Error('Bulk indexing failed');
      }
      const refreshed = await client.indices.refresh({ index });
      if (!refreshed._shards || refreshed._shards.failed) throw new Error('Index refresh failed');
      // A stale request must not replace a newer successful snapshot.
      const latest = await this.snapshots.findLatestSuccessful(siteId, ownerId);
      if (!latest || String(latest._id) !== snapshotId) {
        throw new ConflictException('El snapshot exitoso cambió antes de publicar el índice.');
      }
      publicationAttempted = true;
      const published = await client.indices.updateAliases({ actions: [
        ...previous.map(old => ({ remove: { index: old, alias, must_exist: true } })),
        { add: { index, alias, filter: { term: { ownerId } } } },
      ] });
      if (!published.acknowledged || published.errors) throw new Error('Alias publication failed');
      if (previous.length) {
        try { await client.indices.delete({ index: previous }); }
        catch { this.logger.warn(`El sitio ${siteId} se publicó, pero no se pudieron eliminar sus índices anteriores.`); }
      }
      this.logger.log(`Snapshot ${snapshotId} indexado para el sitio ${siteId}: ${documents.length} documentos.`);
      return { snapshotId, indexedDocuments: documents.length, alias };
    } catch (error) {
      // After a publication timeout the swap may have succeeded: never delete that index.
      if (created && !publicationAttempted) {
        try { await client.indices.delete({ index }); }
        catch { this.logger.warn(`No se pudo limpiar un índice incompleto del sitio ${siteId}.`); }
      }
      if (error instanceof ConflictException) throw error;
      throw new ServiceUnavailableException('No se pudo publicar el snapshot en Elasticsearch. Se conservan los últimos resultados disponibles.');
    }
  }
}
