import { Module } from '@nestjs/common';
import { AccountApiKeyModule } from '../account-api-key/account-api-key.module.js';
import { SitesModule } from '../sites/sites.module.js';
import { ElasticsearchModule } from '../elasticsearch/elasticsearch.module.js';
import { SearchService } from './search.service.js';
import { SearchController } from './search.controller.js';

@Module({
  imports: [AccountApiKeyModule, SitesModule, ElasticsearchModule],
  providers: [SearchService],
  controllers: [SearchController],
})
export class SearchModule {}
