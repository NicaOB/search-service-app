import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AccountApiKeyService } from './account-api-key.service.js';

export type ApiKeyRequest = Request & { searchOwnerId?: string };

// Search requests use the account API Key; it never grants management access.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly keys: AccountApiKeyService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ApiKeyRequest>();
    request.searchOwnerId = await this.keys.validate(request.headers.authorization);
    return true;
  }
}
