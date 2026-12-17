import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { API_KEY_AUTH } from '../account-api-key/api-key-auth.decorator.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import type { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly issuer: string;
  private readonly audience: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(config: ConfigService, private readonly reflector: Reflector = new Reflector()) {
    const domain = config.getOrThrow<string>('AUTH0_DOMAIN');
    const issuer = new URL(domain.startsWith('https://') ? domain : `https://${domain}`);
    if (issuer.protocol !== 'https:' || issuer.pathname !== '/' || issuer.search || issuer.hash) {
      throw new Error('AUTH0_DOMAIN debe ser el dominio HTTPS del tenant de Auth0.');
    }
    this.issuer = issuer.origin + '/';
    this.audience = config.getOrThrow<string>('AUTH0_AUDIENCE');
    if (!this.audience.trim()) throw new Error('AUTH0_AUDIENCE es obligatorio.');
    this.jwks = createRemoteJWKSet(new URL('.well-known/jwks.json', this.issuer));
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(API_KEY_AUTH, [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<Request & { auth?: JWTPayload }>();
    const match = /^Bearer ([^\s]+)$/i.exec(request.headers.authorization || '');
    if (!match) throw new UnauthorizedException('Se requiere un token Bearer.');
    try {
      const { payload } = await jwtVerify(match[1], this.jwks, {
        issuer: this.issuer,
        audience: this.audience,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'iat', 'sub'],
      });
      request.auth = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
  }
}
