import { PartialType } from '@nestjs/swagger';
import { CreateSnapshotDto } from './create-snapshot.dto.js';

export class UpdateSnapshotDto extends PartialType(CreateSnapshotDto) {}
