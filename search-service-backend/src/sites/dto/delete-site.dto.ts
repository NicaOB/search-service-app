import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteSiteDto {
  @ApiProperty({ description: 'Nombre exacto del sitio para confirmar su eliminación lógica.' })
  @IsString()
  @IsNotEmpty()
  confirmationName: string;
}
