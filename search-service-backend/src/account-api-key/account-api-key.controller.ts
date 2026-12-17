import { Body, Controller, Get, Header, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { AccountApiKeyService } from './account-api-key.service.js';
import { RotateApiKeyDto } from './rotate-api-key.dto.js';
import { UpdateRotationSettingsDto } from './update-rotation-settings.dto.js';

@ApiTags('Account API Key')
@Controller('account/api-key')
export class AccountApiKeyController {
  constructor(private readonly keys: AccountApiKeyService) {}

  @Get('rotation-settings')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consultar la frecuencia y próxima fecha de rotación de la cuenta' })
  getRotationSettings(@CurrentUser() ownerId: string) { return this.keys.getRotationSettings(ownerId); }

  @Patch('rotation-settings')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Activar o desactivar la rotación mensual o anual de la cuenta' })
  updateRotationSettings(@CurrentUser() ownerId: string, @Body() input: UpdateRotationSettingsDto) {
    return this.keys.updateRotationSettings(ownerId, input.rotationFrequency);
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consultar la API Key de la cuenta autenticada' })
  get(@CurrentUser() ownerId: string) { return this.keys.get(ownerId); }

  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Crear la API Key si no existe, o devolver la actual' })
  getOrCreate(@CurrentUser() ownerId: string) { return this.keys.getOrCreate(ownerId); }

  @Post('rotate')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Reemplazar la API Key de la cuenta e invalidar la anterior' })
  rotate(@CurrentUser() ownerId: string, @Body() input: RotateApiKeyDto) {
    return this.keys.rotate(ownerId, input.currentApiKey);
  }
}
