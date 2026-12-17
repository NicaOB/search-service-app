import 'reflect-metadata';
import { Logger, type ExecutionContext, type INestApplication } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createHash, randomBytes } from 'node:crypto';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from '../auth/auth.guard.js';
import { AccountApiKey, AccountApiKeySchema } from './account-api-key.schema.js';
import { AccountApiKeyModule } from './account-api-key.module.js';
import { AccountApiKeyService } from './account-api-key.service.js';
import { ApiKeyGuard } from './api-key.guard.js';
import { createValidationPipe } from '../common/validation.js';
import { SearchModule } from '../search/search.module.js';
import { Site } from '../schemas/site.schema.js';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service.js';
import { nextKeyRotation } from './rotation-frequency.js';

const jwks = vi.hoisted(() => ({ resolve: undefined as unknown }));
vi.mock('jose', async original => ({
  ...await original<typeof import('jose')>(),
  createRemoteJWKSet: vi.fn(() => jwks.resolve),
}));

const secret = randomBytes(32).toString('hex');
const alice = 'auth0|alice';
const bob = 'auth0|bob';
type StoredKey = AccountApiKey;

function matches(row: StoredKey, filter: Record<string, unknown>): boolean {
  return Object.entries(filter).every(([field, expected]) => {
    const actual = row[field as keyof StoredKey];
    if (expected && typeof expected === 'object') {
      if ('$in' in expected && Array.isArray(expected.$in)) return expected.$in.some(value => value === actual || (value === null && actual == null));
      if ('$lte' in expected) return actual instanceof Date && expected.$lte instanceof Date && actual <= expected.$lte;
      if ('$type' in expected && '$regex' in expected) return typeof actual === 'string' && new RegExp(String(expected.$regex)).test(actual);
    }
    return actual === expected;
  });
}

describe('API Key por cuenta: servicios reales con MongoDB simulado', () => {
  let app: INestApplication;
  let keys: AccountApiKeyService;
  let guard: ApiKeyGuard;
  let config: ConfigService;
  let tokens: Record<string, string>;
  let rows: StoredKey[];
  const init = vi.fn();
  const findOneAndUpdate = vi.fn();
  const query = (read: () => StoredKey | null) => ({
    select() { return this; },
    exec: () => Promise.resolve().then(read),
  });
  const store = {
    init,
    findOne: vi.fn((filter: Record<string, unknown>) => query(() => {
      const row = rows.find(item => matches(item, filter));
      return row ? Object.assign({}, row) : null;
    })),
    find: vi.fn((filter: Record<string, unknown>) => ({
      select() { return this; },
      exec: async () => rows.filter(row => matches(row, filter)).map(row => Object.assign({}, row)),
    })),
    findOneAndUpdate,
  };

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    jwks.resolve = createLocalJWKSet({ keys: [await exportJWK(pair.publicKey)] });
    tokens = {};
    for (const ownerId of [alice, bob]) {
      tokens[ownerId] = await new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setSubject(ownerId)
        .setIssuer('https://example.auth0.com/').setAudience('https://search-service-api')
        .setIssuedAt().setExpirationTime('15m').sign(pair.privateKey);
    }
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [() => ({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api', API_KEY_ENCRYPTION_KEY: secret })] }), AccountApiKeyModule, SearchModule],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    }).overrideProvider(getModelToken(AccountApiKey.name)).useValue(store)
      .overrideProvider(getModelToken(Site.name)).useValue({ find: () => ({ select() { return this; }, exec: async () => [] }) })
      .overrideProvider(ElasticsearchService).useValue({})
      .compile();
    keys = module.get(AccountApiKeyService);
    guard = module.get(ApiKeyGuard);
    config = module.get(ConfigService);
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    rows = [];
    config.set('API_KEY_ENCRYPTION_KEY', secret);
    init.mockClear().mockResolvedValue(undefined);
    findOneAndUpdate.mockReset().mockImplementation((filter: Record<string, unknown>, update: { $setOnInsert?: StoredKey; $set?: Partial<StoredKey> }, options: { upsert?: boolean }) => query(() => {
      let row = rows.find(item => matches(item, filter));
      if (!row && options.upsert && update.$setOnInsert) { row = Object.assign({}, update.$setOnInsert); rows.push(row); }
      if (row && update.$set) Object.assign(row, update.$set);
      return row ? Object.assign({}, row) : null;
    }));
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
  afterAll(async () => { await app.close(); });

  async function ensure(ownerId = alice) {
    const response = await request(app.getHttpServer()).post('/account/api-key').auth(tokens[ownerId], { type: 'bearer' }).expect(200);
    return response.body.apiKey as string;
  }

  it('GET no genera una clave; POST la genera y GET siempre devuelve la misma', async () => {
    const initial = await request(app.getHttpServer()).get('/account/api-key').auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(initial.body).toEqual({ apiKey: null });
    const apiKey = await ensure();
    expect(apiKey).toMatch(/^ss_[a-f0-9]{64}$/);
    const read = await request(app.getHttpServer()).get('/account/api-key').auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(read.body).toEqual({ apiKey });
    expect(read.headers['cache-control']).toBe('no-store');
    expect(await ensure()).toBe(apiKey);
    expect(rows).toHaveLength(1);
  });

  it('guarda solo cifrado, IV, autenticación GCM y hash; nunca la clave original', async () => {
    const apiKey = await ensure();
    expect(rows[0].keyHash).toBe(createHash('sha256').update(apiKey).digest('hex'));
    expect(rows[0].iv).toHaveLength(24);
    expect(rows[0].authTag).toHaveLength(32);
    expect(JSON.stringify(rows)).not.toContain(apiKey);
    expect(findOneAndUpdate.mock.calls[0][2]).toMatchObject({ upsert: true, returnDocument: 'after' });
    expect(init).toHaveBeenCalled();
  });

  it('dos cuentas tienen claves diferentes y la validación identifica solo al propietario correcto', async () => {
    const a = await ensure(alice);
    const b = await ensure(bob);
    expect(a).not.toBe(b);
    await expect(keys.validate(a)).resolves.toBe(alice);
    await expect(keys.validate(b)).resolves.toBe(bob);
    const read = await request(app.getHttpServer()).get('/account/api-key?ownerId=auth0%7Calice').auth(tokens[bob], { type: 'bearer' }).expect(200);
    expect(read.body).toEqual({ apiKey: b });
  });

  it('rota una sola clave, invalida la anterior en /search y mantiene visible la nueva', async () => {
    const previous = await ensure();
    const before = Object.assign({}, rows[0]);
    await request(app.getHttpServer()).get('/search?q=prueba').set('Authorization', previous).expect(200, []);
    const result = await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[alice], { type: 'bearer' })
      .send({ currentApiKey: previous }).expect(200);
    const next = result.body.apiKey as string;
    expect(next).toMatch(/^ss_[a-f0-9]{64}$/);
    expect(next).not.toBe(previous);
    expect(result.headers['cache-control']).toBe('no-store');
    expect(rows).toHaveLength(1);
    expect(rows[0].ownerId).toBe(alice);
    expect(rows[0].keyHash).not.toBe(before.keyHash);
    expect(rows[0].iv).not.toBe(before.iv);
    expect(rows[0].authTag).not.toBe(before.authTag);
    expect(JSON.stringify(rows)).not.toContain(previous);
    expect(JSON.stringify(rows)).not.toContain(next);
    await expect(keys.validate(previous)).rejects.toMatchObject({ status: 401 });
    await expect(keys.validate(next)).resolves.toBe(alice);
    await request(app.getHttpServer()).get('/search?q=prueba').set('Authorization', previous).expect(401);
    await request(app.getHttpServer()).get('/search?q=prueba').set('Authorization', next).expect(200, []);
    await request(app.getHttpServer()).get('/account/api-key').auth(tokens[alice], { type: 'bearer' }).expect(200, { apiKey: next });
    expect(await ensure()).toBe(next);
    const [filter, update, options] = findOneAndUpdate.mock.calls.find(call => call[1].$set)!;
    expect(filter).toEqual({ ownerId: alice, keyHash: before.keyHash, rotationVersion: { $in: [0, null] } });
    expect(update.$set).not.toHaveProperty('ownerId');
    expect(options.upsert).not.toBe(true);
  });

  it('rotar una cuenta no modifica las claves de otra ni permite elegir otro propietario', async () => {
    const a = await ensure(alice);
    const b = await ensure(bob);
    const beforeB = Object.assign({}, rows.find(row => row.ownerId === bob)!);
    await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[bob], { type: 'bearer' })
      .send({ currentApiKey: a }).expect(409);
    await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[alice], { type: 'bearer' })
      .send({ currentApiKey: a, ownerId: bob }).expect(400);
    await request(app.getHttpServer()).post('/account/api-key/rotate?ownerId=auth0%7Cbob').auth(tokens[alice], { type: 'bearer' })
      .send({ currentApiKey: a }).expect(200);
    expect(rows.find(row => row.ownerId === bob)).toEqual(beforeB);
    await expect(keys.validate(b)).resolves.toBe(bob);
  });

  it('dos rotaciones concurrentes desde la misma clave tienen un único ganador', async () => {
    const previous = await ensure();
    const outcomes = await Promise.allSettled([keys.rotate(alice, previous), keys.rotate(alice, previous)]);
    const successes = outcomes.filter((outcome): outcome is PromiseFulfilledResult<{ apiKey: string }> => outcome.status === 'fulfilled');
    expect(successes).toHaveLength(1);
    const failure = outcomes.find(outcome => outcome.status === 'rejected') as PromiseRejectedResult;
    expect(failure.reason).toMatchObject({ status: 409 });
    expect(rows).toHaveLength(1);
    await expect(keys.get(alice)).resolves.toEqual(successes[0].value);
    await expect(keys.validate(successes[0].value.apiKey)).resolves.toBe(alice);
    await expect(keys.rotate(alice, previous)).rejects.toMatchObject({ status: 409 });
  });

  it('rotar exige Auth0; conocer la API Key no autoriza a reemplazarla', async () => {
    const previous = await ensure();
    for (const authorization of [undefined, previous, `Bearer ${previous}`]) {
      const operation = request(app.getHttpServer()).post('/account/api-key/rotate').send({ currentApiKey: previous });
      if (authorization) operation.set('Authorization', authorization);
      await operation.expect(401);
    }
    await expect(keys.validate(previous)).resolves.toBe(alice);
  });

  it.each([{}, { currentApiKey: '' }, { currentApiKey: null }, { currentApiKey: 1 }, { currentApiKey: { $ne: null } }, { currentApiKey: 'invalid' }])('rechaza solicitudes de rotación inválidas: %j', async body => {
    const previous = await ensure();
    await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[alice], { type: 'bearer' }).send(body).expect(400);
    await expect(keys.validate(previous)).resolves.toBe(alice);
  });

  it('sin cifrado válido o sin una clave previa no crea ni reemplaza registros', async () => {
    await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[alice], { type: 'bearer' })
      .send({ currentApiKey: `ss_${'a'.repeat(64)}` }).expect(409);
    expect(rows).toHaveLength(0);
    const previous = await ensure();
    const before = Object.assign({}, rows[0]);
    config.set('API_KEY_ENCRYPTION_KEY', '');
    await request(app.getHttpServer()).post('/account/api-key/rotate').auth(tokens[alice], { type: 'bearer' }).send({ currentApiKey: previous }).expect(503);
    expect(rows[0]).toEqual(before);
    await expect(keys.validate(previous)).resolves.toBe(alice);
  });

  it('consultar configuración no crea claves y las cuentas nuevas comienzan en manual', async () => {
    await request(app.getHttpServer()).get('/account/api-key/rotation-settings').auth(tokens[alice], { type: 'bearer' })
      .expect(200, { rotationFrequency: 'MANUAL', nextRotationAt: null, lastRotatedAt: null });
    expect(rows).toHaveLength(0);
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('claves anteriores sin campos de calendario siguen manuales y pueden rotarse', async () => {
    const previous = await ensure();
    delete rows[0].rotationFrequency;
    delete rows[0].rotationVersion;
    delete rows[0].lastRotatedAt;
    delete rows[0].nextRotationAt;
    await expect(keys.getRotationSettings(alice)).resolves.toEqual({ rotationFrequency: 'MANUAL', nextRotationAt: null, lastRotatedAt: null });
    const replacement = await keys.rotate(alice, previous);
    await expect(keys.validate(previous)).rejects.toMatchObject({ status: 401 });
    await expect(keys.validate(replacement.apiKey)).resolves.toBe(alice);
    expect(rows[0].nextRotationAt).toBeNull();
  });

  it('habilitar mensual crea la clave si falta y guarda su primera fecha sin rotarla', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const now = new Date();
    vi.setSystemTime(now);
    const result = await request(app.getHttpServer()).patch('/account/api-key/rotation-settings').auth(tokens[alice], { type: 'bearer' })
      .send({ rotationFrequency: 'MONTHLY' }).expect(200);
    expect(result.body).toEqual({ rotationFrequency: 'MONTHLY', nextRotationAt: nextKeyRotation('MONTHLY', now)!.toISOString(), lastRotatedAt: null });
    expect(result.headers['cache-control']).toBe('no-store');
    expect(rows).toHaveLength(1);
    const key = (await keys.get(alice)).apiKey!;
    await expect(keys.validate(key)).resolves.toBe(alice);
    await expect(keys.rotateDueKeys(now)).resolves.toBe(0);
    expect(result.body).not.toHaveProperty('keyHash');
    expect(result.body).not.toHaveProperty('apiKey');
  });

  it('cambiar frecuencia reprograma, guardarla sin cambios conserva la fecha y desactivar no cambia la clave', async () => {
    const apiKey = await ensure();
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = new Date('2026-01-15T15:00:00Z');
    vi.setSystemTime(start);
    const initial = await keys.updateRotationSettings(alice, 'MONTHLY');
    vi.setSystemTime(new Date('2026-01-20T15:00:00Z'));
    await expect(keys.updateRotationSettings(alice, 'MONTHLY')).resolves.toEqual(initial);
    const annual = await keys.updateRotationSettings(alice, 'YEARLY');
    expect(annual.nextRotationAt).toEqual(new Date('2027-01-20T15:00:00Z'));
    config.set('API_KEY_ENCRYPTION_KEY', '');
    const disabled = await keys.updateRotationSettings(alice, 'MANUAL');
    expect(disabled).toMatchObject({ rotationFrequency: 'MANUAL', nextRotationAt: null });
    await expect(keys.rotateDueKeys(new Date('2028-01-01T00:00:00Z'))).resolves.toBe(0);
    await expect(keys.validate(apiKey)).resolves.toBe(alice);
  });

  it('rotación automática mensual invalida la anterior y no se repite en la misma revisión', async () => {
    const previous = await ensure();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-31T15:00:00Z'));
    const scheduled = await keys.updateRotationSettings(alice, 'MONTHLY');
    const due = scheduled.nextRotationAt!;
    await expect(keys.rotateDueKeys(new Date(due.getTime() - 1))).resolves.toBe(0);
    await expect(keys.rotateDueKeys(due)).resolves.toBe(1);
    await expect(keys.validate(previous)).rejects.toMatchObject({ status: 401 });
    const next = (await keys.get(alice)).apiKey!;
    await expect(keys.validate(next)).resolves.toBe(alice);
    await expect(keys.getRotationSettings(alice)).resolves.toEqual({ rotationFrequency: 'MONTHLY', lastRotatedAt: due, nextRotationAt: new Date('2026-03-28T15:00:00Z') });
    await expect(keys.rotateDueKeys(due)).resolves.toBe(0);
    expect((await keys.get(alice)).apiKey).toBe(next);
  });

  it('una revisión tardía tras reinicio rota una sola vez desde el momento actual', async () => {
    await ensure();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2024-02-29T15:00:00Z'));
    await keys.updateRotationSettings(alice, 'YEARLY');
    const now = new Date('2027-04-02T15:00:00Z');
    await expect(keys.rotateDueKeys(now)).resolves.toBe(1);
    await expect(keys.getRotationSettings(alice)).resolves.toMatchObject({ lastRotatedAt: now, nextRotationAt: new Date('2028-04-02T15:00:00Z') });
    await expect(keys.rotateDueKeys(now)).resolves.toBe(0);
  });

  it('rotar manualmente reinicia el plazo automático sin modificar otras cuentas', async () => {
    const a = await ensure(alice);
    const b = await ensure(bob);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
    await keys.updateRotationSettings(alice, 'MONTHLY');
    const manualDate = new Date('2026-01-20T12:00:00Z');
    vi.setSystemTime(manualDate);
    const replacement = await keys.rotate(alice, a);
    await expect(keys.getRotationSettings(alice)).resolves.toEqual({ rotationFrequency: 'MONTHLY', lastRotatedAt: manualDate, nextRotationAt: new Date('2026-02-20T12:00:00Z') });
    await expect(keys.validate(replacement.apiKey)).resolves.toBe(alice);
    await expect(keys.validate(b)).resolves.toBe(bob);
    await expect(keys.getRotationSettings(bob)).resolves.toMatchObject({ rotationFrequency: 'MANUAL', nextRotationAt: null });
  });

  it('dos revisiones simultáneas no rotan dos veces la misma cuenta', async () => {
    await ensure();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
    const scheduled = await keys.updateRotationSettings(alice, 'MONTHLY');
    const counts = await Promise.all([keys.rotateDueKeys(scheduled.nextRotationAt!), keys.rotateDueKeys(scheduled.nextRotationAt!)]);
    expect(counts.reduce((total, count) => total + count, 0)).toBe(1);
  });

  it('desactivar entre consulta y escritura impide la rotación pendiente', async () => {
    const previous = await ensure();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
    const scheduled = await keys.updateRotationSettings(alice, 'MONTHLY');
    const write = findOneAndUpdate.getMockImplementation()!;
    findOneAndUpdate.mockImplementationOnce((filter, update, options) => {
      rows[0].rotationFrequency = 'MANUAL'; rows[0].nextRotationAt = null;
      rows[0].rotationVersion = (rows[0].rotationVersion ?? 0) + 1;
      return write(filter, update, options);
    });
    await expect(keys.rotateDueKeys(scheduled.nextRotationAt!)).resolves.toBe(0);
    await expect(keys.validate(previous)).resolves.toBe(alice);
  });

  it('errores de una cuenta no bloquean otras rotaciones y nunca registran claves', async () => {
    const a = await ensure(alice);
    const b = await ensure(bob);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
    const scheduled = await keys.updateRotationSettings(alice, 'MONTHLY');
    await keys.updateRotationSettings(bob, 'MONTHLY');
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    findOneAndUpdate.mockImplementationOnce(() => ({ select() { return this; }, exec: async () => { throw new Error('Database failure'); } }));
    await expect(keys.rotateDueKeys(scheduled.nextRotationAt!)).resolves.toBe(1);
    await expect(keys.validate(a)).resolves.toBe(alice);
    await expect(keys.validate(b)).rejects.toMatchObject({ status: 401 });
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain(a);
    expect(JSON.stringify(log.mock.calls)).not.toContain(b);
    await expect(keys.rotateDueKeys(scheduled.nextRotationAt!)).resolves.toBe(1);
    await expect(keys.validate(a)).rejects.toMatchObject({ status: 401 });
  });

  it('configurar rotación exige Auth0 y usa solo la cuenta del JWT', async () => {
    for (const method of ['get', 'patch'] as const) {
      await request(app.getHttpServer())[method]('/account/api-key/rotation-settings').expect(401);
      await request(app.getHttpServer())[method]('/account/api-key/rotation-settings').set('Authorization', `ss_${'a'.repeat(64)}`).expect(401);
    }
    await request(app.getHttpServer()).patch('/account/api-key/rotation-settings').auth(tokens[alice], { type: 'bearer' }).send({ rotationFrequency: 'YEARLY' }).expect(200);
    const response = await request(app.getHttpServer()).get('/account/api-key/rotation-settings?ownerId=auth0%7Calice').auth(tokens[bob], { type: 'bearer' }).expect(200);
    expect(response.body.rotationFrequency).toBe('MANUAL');
    expect(rows).toHaveLength(1);
    expect(rows[0].ownerId).toBe(alice);
  });

  it.each([{}, { rotationFrequency: 'WEEKLY' }, { rotationFrequency: null }, { rotationFrequency: true }, { rotationFrequency: 'MONTHLY', ownerId: bob }])('valida configuración de rotación: %j', async body => {
    await request(app.getHttpServer()).patch('/account/api-key/rotation-settings').auth(tokens[alice], { type: 'bearer' }).send(body).expect(400);
    expect(rows).toHaveLength(0);
  });

  it('el cliente no elige el propietario enviándolo en el body', async () => {
    await request(app.getHttpServer()).post('/account/api-key').auth(tokens[bob], { type: 'bearer' }).send({ ownerId: alice }).expect(200);
    expect(rows).toHaveLength(1);
    expect(rows[0].ownerId).toBe(bob);
  });

  it('visitas concurrentes devuelven una sola clave permanente', async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => keys.getOrCreate(alice)));
    expect(new Set(results.map(item => item.apiKey)).size).toBe(1);
    expect(rows).toHaveLength(1);
  });

  it('recupera la clave ganadora si MongoDB rechaza un upsert concurrente por índice único', async () => {
    findOneAndUpdate.mockImplementationOnce((_filter: unknown, update: { $setOnInsert: StoredKey }) => ({
      select() { return this; }, exec: () => {
        rows.push(Object.assign({}, update.$setOnInsert));
        return Promise.reject(Object.assign(new Error('Duplicate key'), { code: 11000 }));
      },
    }));
    const { apiKey } = await keys.getOrCreate(alice);
    expect(await keys.get(alice)).toEqual({ apiKey });
    expect(rows).toHaveLength(1);
  });

  it.each(['get', 'post'] as const)('%s requiere Auth0 y no acepta API Keys para administrar la cuenta', async method => {
    const apiKey = await ensure();
    await request(app.getHttpServer())[method]('/account/api-key').expect(401);
    await request(app.getHttpServer())[method]('/account/api-key').set('Authorization', apiKey).expect(401);
    await request(app.getHttpServer())[method]('/account/api-key').set('Authorization', `Bearer ${apiKey}`).expect(401);
  });

  it.each([undefined, '', 'invalid', `Bearer ss_${'a'.repeat(64)}`, `ss_${'a'.repeat(64)}`])('validación rechaza claves inválidas, desconocidas o con prefijo Bearer: %s', async apiKey => {
    await expect(keys.validate(apiKey)).rejects.toMatchObject({ status: 401 });
  });

  it('el guard prepara searchOwnerId desde Authorization sin permitir elegir otra cuenta', async () => {
    const apiKey = await ensure();
    const req = { headers: { authorization: apiKey }, searchOwnerId: bob };
    const context = { switchToHttp: () => ({ getRequest: () => req }) } as ExecutionContext;
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.searchOwnerId).toBe(alice);
    req.headers.authorization = 'invalid';
    await expect(guard.canActivate(context)).rejects.toMatchObject({ status: 401 });
  });

  it('sin configuración de cifrado devuelve 503 sin crear registros', async () => {
    config.set('API_KEY_ENCRYPTION_KEY', '');
    await request(app.getHttpServer()).post('/account/api-key').auth(tokens[alice], { type: 'bearer' }).expect(503);
    expect(rows).toHaveLength(0);
  });

  it('no reemplaza ni expone la clave si cambió la configuración de cifrado', async () => {
    await ensure();
    const original = Object.assign({}, rows[0]);
    config.set('API_KEY_ENCRYPTION_KEY', randomBytes(32).toString('hex'));
    await expect(keys.getOrCreate(alice)).rejects.toMatchObject({ status: 503 });
    expect(rows[0]).toEqual(original);
  });

  it('rechaza ciphertext alterado y registros cifrados para otra cuenta', async () => {
    await ensure();
    const encryptedKey = rows[0].encryptedKey;
    rows[0].encryptedKey = `ff${encryptedKey.slice(2)}`;
    if (rows[0].encryptedKey === encryptedKey) rows[0].encryptedKey = `00${encryptedKey.slice(2)}`;
    await expect(keys.get(alice)).rejects.toMatchObject({ status: 503 });
    rows[0].encryptedKey = encryptedKey;
    rows[0].ownerId = bob;
    await expect(keys.get(bob)).rejects.toMatchObject({ status: 503 });
  });

  it('define índices únicos por cuenta y hash, con material sensible excluido por defecto', () => {
    const indexes = AccountApiKeySchema.indexes();
    expect(indexes.some(([fields, options]) => fields.ownerId === 1 && options.unique)).toBe(true);
    expect(indexes.some(([fields, options]) => fields.keyHash === 1 && options.unique)).toBe(true);
    for (const field of ['keyHash', 'encryptedKey', 'iv', 'authTag']) {
      expect(AccountApiKeySchema.path(field).options.select).toBe(false);
    }
  });
});
