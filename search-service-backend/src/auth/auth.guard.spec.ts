import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { vi } from 'vitest';
import { AuthGuard } from './auth.guard.js';

const keys = vi.hoisted(() => ({ resolve: undefined as unknown }));
vi.mock('jose', async (importOriginal) => ({
  ...await importOriginal<typeof import('jose')>(),
  createRemoteJWKSet: vi.fn(() => keys.resolve),
}));

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let privateKey: CryptoKey;

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    keys.resolve = createLocalJWKSet({ keys: [await exportJWK(pair.publicKey)] });
    guard = new AuthGuard(new ConfigService({
      AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api',
    }));
  });

  function context(authorization?: string) {
    const request = { headers: { authorization } };
    return { request, context: { switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => context, getClass: () => AuthGuard } as ExecutionContext };
  }

  async function token(issuer = 'https://example.auth0.com/', audience = 'https://search-service-api', expiry = '5m') {
    return new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setSubject('auth0|user')
      .setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime(expiry).sign(privateKey);
  }

  it('acepta un token firmado y expone sus claims', async () => {
    const ctx = context(`Bearer ${await token()}`);
    await expect(guard.canActivate(ctx.context)).resolves.toBe(true);
    expect(ctx.request).toHaveProperty('auth.sub', 'auth0|user');
  });

  it.each([undefined, 'Basic abc', 'Bearer invalid', 'Bearer one two'])('rechaza credenciales inválidas: %s', async authorization => {
    await expect(guard.canActivate(context(authorization).context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    ['https://other.auth0.com/', 'https://search-service-api', '5m'],
    ['https://example.auth0.com/', 'other-api', '5m'],
    ['https://example.auth0.com/', 'https://search-service-api', '-1m'],
  ])('rechaza emisor, audiencia o expiración incorrectos', async (issuer, audience, expiry) => {
    await expect(guard.canActivate(context(`Bearer ${await token(issuer, audience, expiry)}`).context))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza una firma de otra clave', async () => {
    const other = await generateKeyPair('RS256');
    const jwt = await new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setSubject('user')
      .setIssuer('https://example.auth0.com/').setAudience('https://search-service-api')
      .setIssuedAt().setExpirationTime('5m').sign(other.privateKey);
    await expect(guard.canActivate(context(`Bearer ${jwt}`).context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('falla si falta la configuración', () => {
    expect(() => new AuthGuard(new ConfigService())).toThrow();
  });
});
