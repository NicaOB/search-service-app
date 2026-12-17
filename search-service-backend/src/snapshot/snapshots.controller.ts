import { CurrentUser } from '../auth/current-user.decorator.js';
import { PaginationDto } from './dto/pagination.dto.js';
import { ObjectIdPipe } from '../common/object-id.pipe.js';
import { Controller, Get, Header, Param, Query, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { SnapshotsService } from './snapshots.service.js';

@ApiTags('Snapshots')
@Controller('snapshots')
export class SnapshotsController {
  constructor(private readonly snapshotsService: SnapshotsService) {}

  @Get('notifications')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consultar avisos de corridas fallidas de la cuenta autenticada' })
  notifications(@CurrentUser() ownerId: string) {
    return this.snapshotsService.findFailureNotifications(ownerId);
  }

  @Get('site/:siteId')
  @ApiOperation({ summary: 'Obtener el historial de snapshots de un sitio' })
  @ApiResponse({ status: 200, description: 'Lista de snapshots ordenados por fecha descendente.' })
  findBySite(@Param('siteId', ObjectIdPipe) siteId: string, @CurrentUser() ownerId: string) {
    return this.snapshotsService.findBySite(siteId, ownerId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener el detalle de un snapshot específico' })
  @ApiResponse({ status: 200, description: 'Datos del snapshot.' })
  findOne(@Param('id', ObjectIdPipe) id: string, @CurrentUser() ownerId: string) {
    return this.snapshotsService.findOne(id, ownerId);
  }

  @Get(':id/documents')
  @ApiOperation({ summary: 'Obtener los documentos extraídos de un snapshot de forma paginada' })
  @ApiQuery({ name: 'page', required: false, example: 1, description: 'Número de página' })
  @ApiQuery({ name: 'limit', required: false, example: 25, description: 'Cantidad de items por página' })
  findDocuments(
    @Param('id', ObjectIdPipe) id: string,
    @Query() pagination: PaginationDto,
    @CurrentUser() ownerId: string,
  ) {
    return this.snapshotsService.findDocumentsBySnapshot(id, ownerId, pagination.page, pagination.limit);
  }

  @Post('mock-demo/:siteId')
  @ApiOperation({ summary: 'Crear una corrida y documento simulado para demostración' })
  createMockRun(@Param('siteId', ObjectIdPipe) siteId: string, @CurrentUser() ownerId: string) {
    return this.snapshotsService.createMockRun(siteId, ownerId);
  }
}
