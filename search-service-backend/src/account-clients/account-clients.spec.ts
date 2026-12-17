import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Types } from 'mongoose';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from '../auth/auth.guard.js';
import { createValidationPipe } from '../common/validation.js';
import { AccountClient, AccountClientSchema } from './account-client.schema.js';
import { AccountClientsModule } from './account-clients.module.js';
import { AccountClientsService } from './account-clients.service.js';

const jwks = vi.hoisted(() => ({ resolve: undefined as unknown }));
vi.mock('jose', async original => ({ ...await original<typeof import('jose')>(), createRemoteJWKSet: vi.fn(() => jwks.resolve) }));

const alice = 'auth0|alice';
const bob = 'auth0|bob';
const input = { fullName: 'Ana Pérez', phone: '+54 221 555-1234', email: 'ana@example.com' };
type Row = AccountClient & { _id: Types.ObjectId };

describe('Clientes por cuenta: HTTP, JWT, validación y servicios reales con MongoDB simulado', () => {
  let app: INestApplication;
  let service: AccountClientsService;
  let rows: Row[];
  let tokens: Record<string, string>;
  const selected = vi.fn();
  const sorted = vi.fn();
  const store = {
    init: vi.fn(async () => {}),
    find: vi.fn((filter: { ownerId: string }) => ({
      select(fields: string) { selected(fields); return this; },
      sort(order: object) { sorted(order); return this; },
      exec: async () => rows.filter(row => row.ownerId === filter.ownerId).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    })),
    create: vi.fn(async (value: AccountClient) => {
      if (rows.some(row => row.ownerId === value.ownerId && row.email === value.email)) throw Object.assign(new Error('Duplicate'), { code: 11000 });
      const row = Object.assign({ _id: new Types.ObjectId() }, value);
      rows.push(row);
      return row;
    }),
    findOneAndDelete: vi.fn((filter: { _id: Types.ObjectId; ownerId: string }) => ({ exec: async () => {
      const row = rows.find(item => item._id.equals(filter._id) && item.ownerId === filter.ownerId);
      if (row) rows = rows.filter(item => item !== row);
      return row ?? null;
    } })),
  };

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    jwks.resolve = createLocalJWKSet({ keys: [await exportJWK(pair.publicKey)] });
    tokens = {};
    for (const sub of [alice, bob]) {
      tokens[sub] = await new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setSubject(sub)
        .setIssuer('https://example.auth0.com/').setAudience('https://search-service-api').setIssuedAt().setExpirationTime('10m').sign(pair.privateKey);
    }
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [() => ({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api' })] }), AccountClientsModule],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    }).overrideProvider(getModelToken(AccountClient.name)).useValue(store).compile();
    service = module.get(AccountClientsService);
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => { rows = []; vi.clearAllMocks(); });
  afterAll(async () => { await app.close(); });

  const post = (body: object = input, owner = alice) => request(app.getHttpServer()).post('/account/clients').auth(tokens[owner], { type: 'bearer' }).send(body);
  const list = (owner = alice) => request(app.getHttpServer()).get('/account/clients').auth(tokens[owner], { type: 'bearer' });

  it('agrega los tres campos, normaliza entradas y conserva teléfono como texto', async () => {
    const result = await post({ fullName: '  Ana Pérez  ', phone: '  +54 221 555-1234  ', email: '  ANA@EXAMPLE.COM  ' }).expect(201);
    expect(result.body).toEqual({ _id: expect.any(String), ...input });
    expect(result.headers['cache-control']).toBe('no-store');
    expect(rows[0]).toMatchObject({ ownerId: alice, ...input });
    expect(result.body).not.toHaveProperty('ownerId');
    expect(store.init).toHaveBeenCalled();
    const listing = await list().expect(200);
    expect(listing.body).toEqual([result.body]);
    expect(store.find).toHaveBeenCalledWith({ ownerId: alice });
    expect(selected).toHaveBeenCalledWith('_id fullName phone email');
    expect(sorted).toHaveBeenCalledWith({ fullName: 1, _id: 1 });
  });

  it('lista solo clientes propios, aunque se intente elegir otra cuenta en la URL', async () => {
    const a = await post().expect(201);
    const b = await post({ fullName: 'Bob Cliente', phone: '0221 555-4321', email: 'bob@example.com' }, bob).expect(201);
    await list().expect(200, [a.body]);
    await request(app.getHttpServer()).get('/account/clients?ownerId=auth0%7Calice').auth(tokens[bob], { type: 'bearer' }).expect(200, [b.body]);
  });

  it('no repite correos de la misma cuenta pero permite que distintas cuentas registren el mismo contacto', async () => {
    await post().expect(201);
    await post({ ...input, email: 'ANA@example.com' }).expect(409);
    await post(input, bob).expect(201);
    expect(rows).toHaveLength(2);
  });

  it('el índice único protege altas concurrentes del mismo correo', async () => {
    const outcomes = await Promise.allSettled([service.create(alice, input), service.create(alice, input)]);
    expect(outcomes.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect((outcomes.find(item => item.status === 'rejected') as PromiseRejectedResult).reason).toMatchObject({ status: 409 });
    expect(rows).toHaveLength(1);
    expect(AccountClientSchema.indexes().some(([fields, options]) => fields.ownerId === 1 && fields.email === 1 && options.unique)).toBe(true);
  });

  it.each([
    {}, { ...input, fullName: '' }, { ...input, fullName: '  ' }, { ...input, fullName: null }, { ...input, fullName: 42 },
    { ...input, fullName: 'a'.repeat(121) }, { ...input, email: 'invalid' }, { ...input, email: null },
    { ...input, phone: '123' }, { ...input, phone: 'abcdef' }, { ...input, phone: '------' }, { ...input, phone: 2215551234 },
    { ...input, phone: null }, { ...input, ownerId: bob }, { ...input, unexpected: true },
  ])('rechaza campos inválidos o suplantación: %j', async body => {
    await post(body).expect(400);
    expect(store.create).not.toHaveBeenCalled();
    expect(rows).toHaveLength(0);
  });

  it('quita un cliente propio sin alterar clientes de otras cuentas', async () => {
    const a = await post().expect(201);
    const b = await post(input, bob).expect(201);
    await request(app.getHttpServer()).delete(`/account/clients/${a.body._id}`).auth(tokens[bob], { type: 'bearer' }).expect(404);
    await request(app.getHttpServer()).delete(`/account/clients/${a.body._id}`).auth(tokens[alice], { type: 'bearer' }).expect(200, { removed: true });
    await list().expect(200, []);
    await list(bob).expect(200, [b.body]);
    expect(store.findOneAndDelete).toHaveBeenLastCalledWith({ _id: new Types.ObjectId(a.body._id), ownerId: alice });
    await request(app.getHttpServer()).delete(`/account/clients/${a.body._id}`).auth(tokens[alice], { type: 'bearer' }).expect(404);
  });

  it('rechaza IDs inválidos y devuelve 404 para contactos inexistentes', async () => {
    await request(app.getHttpServer()).delete('/account/clients/invalid').auth(tokens[alice], { type: 'bearer' }).expect(400);
    expect(store.findOneAndDelete).not.toHaveBeenCalled();
    await request(app.getHttpServer()).delete(`/account/clients/${new Types.ObjectId().toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(404);
  });

  it.each(['get', 'post', 'delete'] as const)('%s exige Auth0 y no acepta una API Key de búsqueda', async method => {
    const path = method === 'delete' ? `/account/clients/${new Types.ObjectId().toHexString()}` : '/account/clients';
    for (const header of [undefined, `ss_${'a'.repeat(64)}`, `Bearer ss_${'a'.repeat(64)}`]) {
      const operation = request(app.getHttpServer())[method](path);
      if (header) operation.set('Authorization', header);
      if (method === 'post') operation.send(input);
      await operation.expect(401);
    }
    expect(store.find).not.toHaveBeenCalled();
    expect(store.create).not.toHaveBeenCalled();
    expect(store.findOneAndDelete).not.toHaveBeenCalled();
  });
});
