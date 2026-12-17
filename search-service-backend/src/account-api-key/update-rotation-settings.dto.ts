import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import type { RotationFrequency } from './rotation-frequency.js';

export class UpdateRotationSettingsDto {
  @ApiProperty({ enum: ['MANUAL', 'MONTHLY', 'YEARLY'] })
  @IsIn(['MANUAL', 'MONTHLY', 'YEARLY'])
  rotationFrequency: RotationFrequency;
}
