import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, ValidateIf } from 'class-validator';
import { CreateSiteDto } from './create-site.dto.js';

export class UpdateSiteDto extends PartialType(CreateSiteDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({ description: 'Play (true) habilita el crawling; Stop (false) impide nuevas ejecuciones.' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  declare isEnabled?: boolean;
}
