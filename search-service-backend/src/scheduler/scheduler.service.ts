import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SitesService } from '../sites/sites.service.js';
import { CrawlExecutionService } from '../crawler/crawl-execution.service.js';

@Injectable()
export class SchedulerService implements OnModuleDestroy {
  private readonly logger = new Logger(SchedulerService.name);
  private readonly active = new Map<string, Promise<void>>();
  private stopping = false;

  constructor(private readonly sites: SitesService, private readonly execution: CrawlExecutionService) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'crawler-scheduler', waitForCompletion: true })
  async checkDueSites(): Promise<void> {
    if (this.stopping) return;
    try {
      const sites = await this.sites.findDueForExecution(new Date());
      for (const site of sites) {
        if (this.stopping) break;
        const id = String(site._id);
        if (this.active.has(id)) continue;
        // Register the task before it starts. The cron waits for the query, not the crawls.
        const task = Promise.resolve().then(() => this.runSite(id, site.ownerId))
          .finally(() => { this.active.delete(id); });
        this.active.set(id, task);
      }
    } catch (error) {
      this.logger.error('No se pudieron consultar los sitios pendientes.', error);
    }
  }

  private async runSite(siteId: string, ownerId: string): Promise<void> {
    try {
      await this.execution.crawlSite(siteId, ownerId, true);
      this.logger.log(`Ejecución programada completada para el sitio ${siteId}.`);
    } catch (error) {
      if (error instanceof ConflictException || error instanceof NotFoundException) {
        this.logger.debug(`Sitio ${siteId} omitido: dejó de estar disponible para ejecutar.`);
      } else {
        this.logger.error(`Falló la ejecución programada del sitio ${siteId}.`, error);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    await Promise.allSettled(this.active.values());
  }
}
