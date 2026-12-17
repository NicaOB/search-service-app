import { CurrentUser } from '../auth/current-user.decorator.js';
import { ObjectIdPipe } from '../common/object-id.pipe.js';
import { Controller, Get, Post, Body, Param, Delete, Patch, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SitesService } from './sites.service.js';
import { CreateSiteDto } from './dto/create-site.dto.js';
import { UpdateSiteDto } from './dto/update-site.dto.js';
import { DeleteSiteDto } from './dto/delete-site.dto.js';

@ApiTags('Sites')
@Controller('sites')
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get('archived')
  @ApiOperation({ summary: 'Listar los sitios archivados de la cuenta' })
  findArchived(@CurrentUser() ownerId: string) {
    return this.sitesService.findArchived(ownerId);
  }

  @Post(':id/archive')
  @ApiOperation({ summary: 'Archivar y detener un sitio, conservando su historial' })
  archive(@Param('id', ObjectIdPipe) id: string, @CurrentUser() ownerId: string) {
    return this.sitesService.archive(id, ownerId);
  }

  @Post(':id/unarchive')
  @HttpCode(200)
  @ApiOperation({ summary: 'Desarchivar un sitio y mantenerlo en Stop' })
  unarchive(@Param('id', ObjectIdPipe) id: string, @CurrentUser() ownerId: string) {
    return this.sitesService.unarchive(id, ownerId);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un nuevo sitio para inspeccionar' })
  @ApiResponse({ status: 201, description: 'Sitio registrado exitosamente.' })
  create(@Body() createSiteDto: CreateSiteDto, @CurrentUser() ownerId: string) {
    return this.sitesService.create(createSiteDto, ownerId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos los sitios registrados' })
  findAll(@CurrentUser() ownerId: string) {
    return this.sitesService.findAll(ownerId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener la configuración de un sitio por ID' })
  findOne(@Param('id', ObjectIdPipe) id: string, @CurrentUser() ownerId: string) {
    return this.sitesService.findOne(id, ownerId);
  }
  
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar la configuración de un sitio web' })
  @ApiResponse({ status: 200, description: 'Sitio actualizado exitosamente.' })
  @ApiResponse({ status: 404, description: 'Sitio no encontrado.' })
  update(@Param('id', ObjectIdPipe) id: string, @Body() updateSiteDto: UpdateSiteDto, @CurrentUser() ownerId: string) {
    return this.sitesService.update(id, updateSiteDto, ownerId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar lógicamente un sitio archivado sin borrar sus snapshots ni documentos' })
  remove(@Param('id', ObjectIdPipe) id: string, @CurrentUser() ownerId: string, @Body() confirmation: DeleteSiteDto) {
    return this.sitesService.remove(id, ownerId, confirmation.confirmationName);
  }
}
