import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { createHash } from 'node:crypto';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from '../auth/auth.guard.js';
import { AccountApiKey } from '../account-api-key/account-api-key.schema.js';
import { Site } from '../schemas/site.schema.js';
import { ElasticsearchService } from '../elasticsearch/elasticsearch.service.js';
import { SearchModule } from './search.module.js';
import { createValidationPipe } from '../common/validation.js';

const alice = 'auth0|alice';
const bob = 'auth0|bob';
const keyA = `ss_${'a'.repeat(64)}`;
const keyB = `ss_${'b'.repeat(64)}`;
const siteA = new Types.ObjectId().toHexString();
const siteB = new Types.ObjectId().toHexString();
const data = { Id: 78912, Customer: 'Jason Sweet', Quantity: 1, Price: 18, nested: { values: ['auto', 'rojo'] } };

function response(hits: object[] = [], pit = 'pit-latest') {
  return { pit_id: pit, timed_out: false, _shards: { failed: 0 }, hits: { hits } };
}
function hit(ownerId = alice, siteId = siteA, content = data, sort = [1, 1]) {
  return { _source: { ownerId, siteId, data: content }, sort };
}

describe('GET /search: HTTP y guards reales, MongoDB/Elasticsearch simulados', () => {
  let app: INestApplication;
  const keys = new Map([
    [createHash('sha256').update(keyA).digest('hex'), alice],
    [createHash('sha256').update(keyB).digest('hex'), bob],
  ]);
  const sites = { find: vi.fn() };
  const client = { openPointInTime: vi.fn(), search: vi.fn(), closePointInTime: vi.fn() };
  const elasticsearch = { getClient: vi.fn(() => client) };
  const warn = vi.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [() => ({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api' })] }), SearchModule],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    })
      .overrideProvider(getModelToken(AccountApiKey.name)).useValue({
        findOne: (filter: { keyHash: string }) => ({ select() { return this; },
          exec: () => Promise.resolve(keys.has(filter.keyHash) ? { ownerId: keys.get(filter.keyHash) } : null) }),
      })
      .overrideProvider(getModelToken(Site.name)).useValue(sites)
      .overrideProvider(ElasticsearchService).useValue(elasticsearch)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(warn);
    sites.find.mockReset().mockImplementation((filter: { ownerId: string }) => ({
      select() { return this; }, exec: () => Promise.resolve([{ _id: new Types.ObjectId(filter.ownerId === alice ? siteA : siteB) }]),
    }));
    client.openPointInTime.mockReset().mockResolvedValue({ id: 'pit-initial', _shards: { failed: 0 } });
    client.search.mockReset().mockResolvedValue(response());
    client.closePointInTime.mockReset().mockResolvedValue({ succeeded: true });
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => { await app.close(); });

  it('un sitio eliminado lógicamente no permite consultar documentos aunque su índice siga existiendo', async () => {
    const retained = { _id: new Types.ObjectId(siteA), ownerId: alice, isDeleted: true };
    sites.find.mockImplementation((filter: { ownerId: string; isDeleted?: { $ne: boolean } }) => ({
      select() { return this; },
      exec: async () => retained.ownerId === filter.ownerId && (!filter.isDeleted || retained.isDeleted !== filter.isDeleted.$ne) ? [retained] : [],
    }));
    client.search.mockResolvedValue(response([hit()]));
    await request(app.getHttpServer()).get('/search?q=auto+rojo').set('Authorization', keyA).expect(200, []);
    expect(sites.find).toHaveBeenCalledWith({ ownerId: alice, isDeleted: { $ne: true } });
    expect(client.openPointInTime).not.toHaveBeenCalled();
    expect(client.search).not.toHaveBeenCalled();
  });

  it('devuelve todos los campos de data, sin metadata interna, y exige AND por cuenta/sitios', async () => {
    client.search.mockResolvedValueOnce(response([hit()])).mockResolvedValueOnce(response());
    const result = await request(app.getHttpServer()).get('/search?q=auto+rojo').set('Authorization', keyA).expect(200);
    expect(result.body).toEqual([data]);
    expect(result.headers['cache-control']).toBe('no-store');
    expect(sites.find).toHaveBeenCalledWith({ ownerId: alice, isDeleted: { $ne: true } });
    expect(client.openPointInTime).toHaveBeenCalledWith({ index: [`search-service-site-${siteA}`], keep_alive: '1m', ignore_unavailable: true, allow_partial_search_results: false });
    expect(client.search.mock.calls[0][0].query).toEqual({ bool: {
      must: [{ match: { searchText: { query: 'auto rojo', operator: 'and' } } }],
      filter: [{ term: { ownerId: alice } }, { terms: { siteId: [siteA] } }],
    } });
    expect(client.closePointInTime).toHaveBeenCalledWith({ id: 'pit-latest' });
  });

  it('otra API Key identifica otra cuenta sin usar la sesión Auth0', async () => {
    client.search.mockResolvedValueOnce(response([hit(bob, siteB)])).mockResolvedValueOnce(response());
    await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyB).expect(200);
    expect(sites.find).toHaveBeenCalledWith({ ownerId: bob, isDeleted: { $ne: true } });
    expect(client.openPointInTime.mock.calls[0][0].index).toEqual([`search-service-site-${siteB}`]);
  });

  it.each([undefined, 'invalid', `ss_${'c'.repeat(64)}`, `Bearer ${keyA}`, 'Bearer eyJ.test.token'])(
    'rechaza credenciales ausentes, desconocidas o Bearer: %s', async authorization => {
      const req = request(app.getHttpServer()).get('/search?q=auto');
      if (authorization) req.set('Authorization', authorization);
      await req.expect(401);
      expect(sites.find).not.toHaveBeenCalled();
      expect(elasticsearch.getClient).not.toHaveBeenCalled();
    },
  );

  it.each(['/sites', '/account/api-key'])(
    'la excepción de Auth0 para search no permite administrar %s con una API Key', async path => {
      await request(app.getHttpServer()).get(path).set('Authorization', keyA).expect(401);
    },
  );

  it.each(['', '?q=', '?q=%20%20', '?q=auto&q=rojo', '?q=auto&ownerId=auth0%7Cbob', '?q=auto&siteId=anything', `?q=${'a'.repeat(501)}`])(
    'valida la consulta y rechaza elegir cuenta/sitio desde query: %s', async query => {
      await request(app.getHttpServer()).get(`/search${query}`).set('Authorization', keyA).expect(400);
      expect(sites.find).not.toHaveBeenCalled();
    },
  );

  it('sin sitios actuales retorna [] sin consultar índices antiguos o de otras cuentas', async () => {
    sites.find.mockReturnValue({ select() { return this; }, exec: () => Promise.resolve([]) });
    const result = await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(200);
    expect(result.body).toEqual([]);
    expect(elasticsearch.getClient).not.toHaveBeenCalled();
  });

  it('sin coincidencias devuelve [] y cierra el contexto', async () => {
    const result = await request(app.getHttpServer()).get('/search?q=inexistente').set('Authorization', keyA).expect(200);
    expect(result.body).toEqual([]);
    expect(client.closePointInTime).toHaveBeenCalled();
  });

  it('recupera todas las páginas sin limitarse a 10, 500 o 1000 documentos', async () => {
    const items = Array.from({ length: 1001 }, (_, i) => hit(alice, siteA, data, [1, i]));
    client.search.mockResolvedValueOnce(response(items.slice(0, 500), 'pit-1'))
      .mockResolvedValueOnce(response(items.slice(500, 1000), 'pit-2'))
      .mockResolvedValueOnce(response(items.slice(1000), 'pit-3')).mockResolvedValueOnce(response([], 'pit-4'));
    const result = await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(200);
    expect(result.body).toHaveLength(1001);
    expect(client.search.mock.calls[1][0].search_after).toEqual([1, 499]);
    expect(client.search.mock.calls[2][0].pit.id).toBe('pit-2');
    expect(client.closePointInTime).toHaveBeenCalledWith({ id: 'pit-4' });
  });

  it.each([hit(bob, siteB), hit(alice, new Types.ObjectId().toHexString()), { _source: { ownerId: alice, siteId: siteA, data: null }, sort: [1, 1] }])(
    'rechaza resultados fuera del alcance o mal formados sin filtrarlos al cliente', async invalid => {
      client.search.mockResolvedValueOnce(response([invalid]));
      const result = await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(503);
      expect(result.body).not.toHaveProperty('data');
      expect(client.closePointInTime).toHaveBeenCalled();
    },
  );

  it('un fallo en la segunda página no devuelve una lista parcial', async () => {
    client.search.mockResolvedValueOnce(response([hit()])).mockRejectedValueOnce(new Error('Secret transport details'));
    const result = await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(503);
    expect(JSON.stringify(result.body)).not.toContain('Secret transport details');
    expect(client.closePointInTime).toHaveBeenCalled();
  });

  it.each([{ timed_out: true }, { _shards: { failed: 1 } }])('rechaza respuestas parciales por timeout/shards: %j', async partial => {
    client.search.mockResolvedValueOnce({ ...response([hit()]), ...partial });
    await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(503);
    expect(client.closePointInTime).toHaveBeenCalled();
  });

  it('un fallo al abrir el contexto devuelve 503 sin intentar cerrarlo', async () => {
    client.openPointInTime.mockRejectedValue(new Error('Unavailable'));
    await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(503);
    expect(client.closePointInTime).not.toHaveBeenCalled();
  });

  it('fallar el cierre no pierde una respuesta completa', async () => {
    client.closePointInTime.mockRejectedValue(new Error('Close failed'));
    await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(200);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('sin acceso a MongoDB no amplía la búsqueda ni consulta Elasticsearch', async () => {
    sites.find.mockReturnValue({ select() { return this; }, exec: () => Promise.reject(new Error('Mongo unavailable')) });
    await request(app.getHttpServer()).get('/search?q=auto').set('Authorization', keyA).expect(503);
    expect(elasticsearch.getClient).not.toHaveBeenCalled();
  });
});
