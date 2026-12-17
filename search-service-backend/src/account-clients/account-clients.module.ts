import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AccountClient, AccountClientSchema } from './account-client.schema.js';
import { AccountClientsController } from './account-clients.controller.js';
import { AccountClientsService } from './account-clients.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: AccountClient.name, schema: AccountClientSchema }])],
  controllers: [AccountClientsController],
  providers: [AccountClientsService],
})
export class AccountClientsModule {}
