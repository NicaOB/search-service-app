import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsFrequency } from '../../common/is-frequency.validator.js';
import { IsIn, IsNotEmpty, IsInt, IsOptional, IsString, IsUrl, Matches, Min, ValidateIf } from 'class-validator';

export class CreateSiteDto {
  @ApiPropertyOptional({ enum: ['FAILED', 'COMPLETED'], default: 'FAILED', description: 'Estado final si fallan páginas enlazadas.' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsIn(['FAILED', 'COMPLETED'])
  linkedPageFailurePolicy?: 'FAILED' | 'COMPLETED';

  @ApiProperty({ example: 'Blog de Noticias', description: 'Nombre del sitio' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'name no puede contener solo espacios.' })
  name: string;

  @ApiProperty({ example: 'https://noticias.example.com', description: 'URL raíz a inspeccionar' })
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @IsNotEmpty()
  rootUrl: string;

  @ApiProperty({ example: 2, description: 'Nivel máximo de profundidad de enlaces', default: 1 })
  @IsInt()
  @Min(1)
  maxDepth: number;

  @ApiProperty({ example: '02:30', description: 'Intervalo entre ejecuciones en HH:MM: horas de dos o más dígitos, minutos de 00 a 59 y duración mayor a cero.', pattern: '^(?!0+:00$)[0-9]{2,}:[0-5][0-9]$' })
  @IsString()
  @IsNotEmpty()
  @IsFrequency()
  frequency: string;

  @ApiProperty({
    example: "function extract(request, response) { return [{ name: $('title').text(), url: request.url }]; }",
    description: 'Snippet JS con la función de extracción Cheerio',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'documentExtractor no puede contener solo espacios.' })
  documentExtractor: string;

  @ApiPropertyOptional({
    example: "function pageResolver(request, response) { var links = []; $('a').each(function() { links.push(this.href); }); return links; }",
    description: 'Snippet JS opcional para resolver enlaces a visitar',
  })
  @IsString()
  @IsOptional()
  pageResolver?: string;
}
