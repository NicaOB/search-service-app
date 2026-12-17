import { Body, Controller, Delete, Get, Header, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ObjectIdPipe } from '../common/object-id.pipe.js';
import { AccountClientsService } from './account-clients.service.js';
import { CreateAccountClientDto } from './create-account-client.dto.js';

@ApiTags('Account clients')
@Controller('account/clients')
export class AccountClientsController {
  constructor(private readonly clients: AccountClientsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los contactos de clientes de la cuenta autenticada' })
  list(@CurrentUser() ownerId: string) { return this.clients.list(ownerId); }

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Agregar un cliente al listado de contactos de la cuenta' })
  create(@CurrentUser() ownerId: string, @Body() input: CreateAccountClientDto) {
    return this.clients.create(ownerId, input);
  }

  @Delete(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Quitar un contacto de cliente de la cuenta' })
  remove(@CurrentUser() ownerId: string, @Param('id', ObjectIdPipe) id: string) {
    return this.clients.remove(ownerId, id);
  }
}
