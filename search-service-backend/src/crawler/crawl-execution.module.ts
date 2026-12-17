import { Module } from '@nestjs/common';
import { SnapshotIndexModule } from '../elasticsearch/snapshot-index.module.js';
import { SitesModule } from '../sites/sites.module.js';
import { SnapshotsModule } from '../snapshot/snapshots.module.js';
import { CrawlerModule } from './crawler.module.js';
import { CrawlExecutionService } from './crawl-execution.service.js';

@Module({
  imports: [SitesModule, SnapshotsModule, CrawlerModule, SnapshotIndexModule],
  providers: [CrawlExecutionService],
  exports: [CrawlExecutionService],
})
export class CrawlExecutionModule {}
