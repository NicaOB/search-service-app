import { Module } from '@nestjs/common';
import { SitesModule } from '../sites/sites.module.js';
import { CrawlExecutionModule } from '../crawler/crawl-execution.module.js';
import { SchedulerService } from './scheduler.service.js';
import { AccountApiKeyModule } from '../account-api-key/account-api-key.module.js';
import { ApiKeyRotationSchedulerService } from './api-key-rotation-scheduler.service.js';

@Module({
  imports: [SitesModule, CrawlExecutionModule, AccountApiKeyModule],
  providers: [SchedulerService, ApiKeyRotationSchedulerService],
})
export class SchedulerModule {}
