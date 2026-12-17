import { Controller, Get, Header, Query, Req, UnauthorizedException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyAuth } from '../account-api-key/api-key-auth.decorator.js';
import type { ApiKeyRequest } from '../account-api-key/api-key.guard.js';
import { SearchQueryDto } from './search-query.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiKeyAuth()
  @ApiSecurity('account-api-key')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Buscar documentos de la cuenta, exigiendo todas las palabras' })
  @ApiOkResponse({ description: 'Lista de objetos data completos de los documentos coincidentes.',
    schema: { type: 'array', items: { type: 'object', additionalProperties: true } } })
  search(@Req() request: ApiKeyRequest, @Query() query: SearchQueryDto) {
    if (!request.searchOwnerId) throw new UnauthorizedException('Se requiere una API Key de cuenta.');
    return this.searchService.search(request.searchOwnerId, query.q);
  }
}
