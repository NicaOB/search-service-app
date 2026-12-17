import { Module } from '@nestjs/common';
import { CrawlerService } from './crawler.service.js';
import { ScriptExtractorService } from './script-extractor.service.js';
import { CrawlPreviewController } from './crawl-preview.controller.js';

@Module({
  controllers: [CrawlPreviewController],
  providers: [CrawlerService, ScriptExtractorService],
  exports: [CrawlerService],
})
export class CrawlerModule {}
