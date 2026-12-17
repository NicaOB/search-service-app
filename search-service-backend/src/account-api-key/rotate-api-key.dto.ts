import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class RotateApiKeyDto {
  @ApiProperty({ description: 'Clave actual mostrada, para impedir rotaciones simultáneas desde una versión anterior.' })
  @IsString()
  @Matches(/^ss_[a-f0-9]{64}$/)
  currentApiKey: string;
}
