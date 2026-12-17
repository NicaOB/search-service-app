import { ConflictException, Injectable, Logger } from '@nestjs/common';
import type { Site } from '../schemas/site.schema.js';
import { SitesService } from '../sites/sites.service.js';
import { SnapshotsService } from '../snapshot/snapshots.service.js';
import { SnapshotStatus } from '../schemas/snapshot.schema.js';
import { CrawlerService } from './crawler.service.js';
import { SnapshotIndexService } from '../elasticsearch/snapshot-index.service.js';
import type { SnapshotDocument } from '../schemas/snapshot.schema.js';
import { traverseSite, type CrawlProgress } from './crawl-traversal.js';

@Injectable()
export class CrawlExecutionService {
  private readonly logger = new Logger(CrawlExecutionService.name);

  constructor(
    private readonly sites: SitesService,
    private readonly crawler: CrawlerService,
    private readonly snapshots: SnapshotsService,
    private readonly indexing: SnapshotIndexService,
  ) {}

  async crawlSite(siteId: string, ownerId: string, onlyIfDue = false) {
    const reservation = await this.sites.reserveExecution(siteId, ownerId, onlyIfDue);
    if (!reservation) {
      throw new ConflictException('El sitio está archivado, en Stop, ya está en ejecución, aún no está pendiente o su frecuencia cambió.');
    }
    let executionFailed = false;
    try {
      return await this.executeReservedSite(siteId, reservation.site, reservation.startedAt);
    } catch (error) {
      executionFailed = true;
      throw error;
    } finally {
      await this.sites.releaseExecution(siteId, ownerId, reservation.startedAt).catch((releaseError: unknown) => {
        this.logger.error(`No se pudo liberar la ejecución del sitio ${siteId}`, releaseError);
        // Preserve the original crawler failure; otherwise report the failed release.
        if (!executionFailed) throw releaseError;
      });
    }
  }

  private async executeReservedSite(siteId: string, site: Site, startedAt: Date) {
    const snapshot = await this.snapshots.startExecution(siteId, startedAt);
    const snapshotId = String(snapshot._id);
    const progress: CrawlProgress = { pagesVisited: 0, documentsExtracted: 0, pageErrors: [] };
    let completed: SnapshotDocument;
    try {
      await traverseSite(this.crawler, site, progress,
        (url, data) => this.snapshots.saveDocument(snapshotId, siteId, url, data),
        (url, message) => this.logger.warn(`Falló la página ${url}: ${message}`),
      );
      completed = await this.snapshots.finishExecution(snapshotId, SnapshotStatus.COMPLETED, progress.pagesVisited, progress.documentsExtracted, undefined, progress.pageErrors);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido durante el crawling.';
      this.logger.error(`Falló el crawling del sitio ${siteId}, snapshot ${snapshotId}: ${message}`);
      try {
        await this.snapshots.finishExecution(snapshotId, SnapshotStatus.FAILED, progress.pagesVisited, progress.documentsExtracted, message, progress.pageErrors);
      } catch (persistenceError) {
        this.logger.error(`No se pudo marcar FAILED el snapshot ${snapshotId}`, persistenceError);
      }
      throw error;
    }
    try {
      await this.indexing.indexLatestSuccessful(siteId, site.ownerId);
    } catch {
      // Crawling succeeded in MongoDB; an index outage must not rewrite it as FAILED.
      this.logger.warn(`Snapshot ${snapshotId} guardado, pero su indexación no se completó. Se podrá reintentar.`);
    }
    return completed;
  }
}
