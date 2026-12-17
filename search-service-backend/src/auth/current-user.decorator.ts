import { createParamDecorator, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { JWTPayload } from 'jose';

// Only AuthGuard may supply this identity; never read it from body/query/headers.
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const request = context.switchToHttp().getRequest<Request & { auth?: JWTPayload }>();
  const subject = request.auth?.sub;
  if (typeof subject !== 'string' || !subject.trim()) {
    throw new UnauthorizedException('Se requiere un usuario autenticado.');
  }
  return subject;
});
