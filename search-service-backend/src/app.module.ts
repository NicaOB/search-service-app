import { Module } from '@nestjs/common';
import { SearchModule } from './search/search.module.js';
import { ElasticsearchModule } from './elasticsearch/elasticsearch.module.js';
import { AccountApiKeyModule } from './account-api-key/account-api-key.module.js';
import { AccountClientsModule } from './account-clients/account-clients.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerModule } from './scheduler/scheduler.module.js';
import { CrawlerModule } from './crawler/crawler.module.js';
import { CrawlExecutionModule } from './crawler/crawl-execution.module.js';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { Site, SiteSchema } from './schemas/site.schema.js';
import { Snapshot, SnapshotSchema } from './schemas/snapshot.schema.js';
import { ExtractedDocument, ExtractedDocumentSchema } from './schemas/extracted-document.schema.js';
import { SitesModule } from './sites/sites.module.js';
import { SnapshotsModule } from './snapshot/snapshots.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    SchedulerModule,
    // Carga las variables de entorno del archivo .env
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Conexión asíncrona a MongoDB Atlas usando la variable de entorno
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    SitesModule,
    AccountApiKeyModule,
    AccountClientsModule,
    SearchModule,
    ElasticsearchModule,
    SnapshotsModule,
    CrawlerModule,
    CrawlExecutionModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: AuthGuard }],
})

export class AppModule {}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Site.name, schema: SiteSchema },
      { name: Snapshot.name, schema: SnapshotSchema },
      { name: ExtractedDocument.name, schema: ExtractedDocumentSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class DatabaseModelsModule {}
