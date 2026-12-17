import { Module } from '@nestjs/common';
import { ElasticsearchModule } from './elasticsearch.module.js';
import { SnapshotsModule } from '../snapshot/snapshots.module.js';
import { SnapshotIndexService } from './snapshot-index.service.js';

@Module({
  imports: [ElasticsearchModule, SnapshotsModule],
  providers: [SnapshotIndexService],
  exports: [SnapshotIndexService],
})
export class SnapshotIndexModule {}
