import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AccountApiKey, AccountApiKeySchema } from './account-api-key.schema.js';
import { AccountApiKeyService } from './account-api-key.service.js';
import { AccountApiKeyController } from './account-api-key.controller.js';
import { ApiKeyGuard } from './api-key.guard.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: AccountApiKey.name, schema: AccountApiKeySchema }])],
  providers: [AccountApiKeyService, ApiKeyGuard],
  controllers: [AccountApiKeyController],
  exports: [AccountApiKeyService, ApiKeyGuard],
})
export class AccountApiKeyModule {}
