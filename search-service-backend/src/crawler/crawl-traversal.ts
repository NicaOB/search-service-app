import type { CrawlerService } from './crawler.service.js';
import { resolvePageLinks } from './page-resolver.js';

export interface CrawlConfiguration {
  rootUrl: string;
  maxDepth: number;
  documentExtractor: string;
  pageResolver?: string;
  linkedPageFailurePolicy?: 'FAILED' | 'COMPLETED';
}

export interface CrawlProgress {
  pagesVisited: number;
  documentsExtracted: number;
  pageErrors: { url: string; message: string }[];
}

// Both previews and scheduled runs use this traversal. Only the caller decides
// whether extracted documents are persisted or retained in memory.
export async function traverseSite(
  crawler: CrawlerService,
  configuration: CrawlConfiguration,
  progress: CrawlProgress,
  onDocument: (url: string, data: Record<string, unknown>) => Promise<void>,
  onPageError?: (url: string, message: string) => void,
): Promise<void> {
  const root = new URL(configuration.rootUrl);
  root.hash = '';
  const queue = [{ url: root.href, depth: 1 }];
  const visited = new Set([root.href]);
  for (let index = 0; index < queue.length; index++) {
    const page = queue[index];
    let url = index === 0 ? configuration.rootUrl : page.url;
    let documents: Record<string, unknown>[];
    let links: string[];
    try {
      const downloaded = await crawler.downloadPage(url, root.hostname);
      const finalUrl = new URL(downloaded.url);
      finalUrl.hash = '';
      if (finalUrl.href !== page.url && visited.has(finalUrl.href)) continue;
      visited.add(finalUrl.href);
      if (finalUrl.href !== page.url) url = finalUrl.href;
      progress.pagesVisited++;
      documents = crawler.extractDocuments(downloaded.html, url, configuration.documentExtractor);
      links = page.depth < (configuration.maxDepth ?? 1)
        ? resolvePageLinks(downloaded.html, url, configuration.rootUrl, configuration.pageResolver) : [];
    } catch (error) {
      if (index === 0) throw error;
      const message = error instanceof Error ? error.message : 'Error desconocido.';
      progress.pageErrors.push({ url, message });
      onPageError?.(url, message);
      continue;
    }
    for (const data of documents) {
      await onDocument(url, data);
      progress.documentsExtracted++;
    }
    for (const link of links) {
      if (visited.has(link)) continue;
      visited.add(link);
      queue.push({ url: link, depth: page.depth + 1 });
    }
  }
  if (progress.pageErrors.length && configuration.linkedPageFailurePolicy !== 'COMPLETED') {
    throw new Error(`Fallaron ${progress.pageErrors.length} páginas enlazadas. Revisá el detalle de errores de la corrida.`);
  }
}
