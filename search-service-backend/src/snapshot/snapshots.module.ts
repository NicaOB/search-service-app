import { Module } from '@nestjs/common';
import { SitesModule } from '../sites/sites.module.js';
import { MongooseModule } from '@nestjs/mongoose';
import { SnapshotsService } from './snapshots.service.js';
import { SnapshotsController } from './snapshots.controller.js';
import { Snapshot, SnapshotSchema } from '../schemas/snapshot.schema.js';
import { Site, SiteSchema } from '../schemas/site.schema.js';
import { ExtractedDocument, ExtractedDocumentSchema } from '../schemas/extracted-document.schema.js';

@Module({
  imports: [
    SitesModule,
    MongooseModule.forFeature([
      { name: Snapshot.name, schema: SnapshotSchema },
      { name: Site.name, schema: SiteSchema },
      { name: ExtractedDocument.name, schema: ExtractedDocumentSchema },
    ]),
  ],
  controllers: [SnapshotsController],
  providers: [SnapshotsService],
  exports: [SnapshotsService],
})
export class SnapshotsModule {}
