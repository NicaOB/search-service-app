import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from './api-key.guard.js';

export const API_KEY_AUTH = 'search-service:api-key-auth';

// Both parts must stay together: skip JWT only where the API Key guard is installed.
export function ApiKeyAuth() {
  return applyDecorators(SetMetadata(API_KEY_AUTH, true), UseGuards(ApiKeyGuard));
}
