import { IsString, Matches, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SearchQueryDto {
  @ApiProperty({ example: 'auto rojo', description: 'Todas las palabras deben coincidir en los valores del documento.', maxLength: 500 })
  @IsString()
  @Matches(/\S/, { message: 'q debe contener texto para buscar.' })
  @MaxLength(500)
  q: string;
}
