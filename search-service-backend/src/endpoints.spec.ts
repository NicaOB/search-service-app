import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi } from 'vitest';
import { SitesController } from './sites/sites.controller.js';
import { SitesService } from './sites/sites.service.js';
import { SnapshotsController } from './snapshot/snapshots.controller.js';
import { SnapshotsService } from './snapshot/snapshots.service.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { createValidationPipe } from './common/validation.js';
import { AuthGuard } from './auth/auth.guard.js';
import { ConfigService } from '@nestjs/config';

const ownerId = 'auth0|test-user';
const id = '507f1f77bcf86cd799439011';
const body = {
  name: 'Noticias', rootUrl: 'https://example.com', maxDepth: 2,
  frequency: '12:50', documentExtractor: 'function extract() { return []; }',
  pageResolver: 'function resolve() { return []; }',
};

describe('Contratos HTTP de todos los controladores (servicios simulados)', () => {
  let app: INestApplication;
  const sites = {
    create: vi.fn(), findAll: vi.fn(), findOne: vi.fn(), update: vi.fn(), remove: vi.fn(),
  };
  const snapshots = {
    findBySite: vi.fn(), findOne: vi.fn(), findDocumentsBySnapshot: vi.fn(), createMockRun: vi.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController, SitesController, SnapshotsController],
      providers: [AppService, { provide: SitesService, useValue: sites }, { provide: SnapshotsService, useValue: snapshots }],
    }).compile();
    app = module.createNestApplication();
    app.use((req: { auth?: { sub: string } }, _res: unknown, next: () => void) => { req.auth = { sub: ownerId }; next(); });
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    for (const mock of [...Object.values(sites), ...Object.values(snapshots)]) mock.mockResolvedValue({ ok: true });
  });
  afterAll(async () => { await app?.close(); });

  it('GET / responde al endpoint raíz', async () => {
    await request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  it('POST /sites recibe todos los campos con sus tipos', async () => {
    await request(app.getHttpServer()).post('/sites').send(body).expect(201);
    expect(sites.create).toHaveBeenCalledWith(expect.objectContaining(body), ownerId);
    expect(sites.create.mock.calls[0][0].maxDepth).toBe(2);
  });

  it('POST /sites permite omitir pageResolver', async () => {
    const { pageResolver: _resolver, ...required } = body;
    await request(app.getHttpServer()).post('/sites').send(required).expect(201);
    expect(sites.create).toHaveBeenCalledWith(expect.objectContaining(required), ownerId);
  });

  it.each([
    { name: '' }, { name: '   ' }, { name: null }, { rootUrl: 'example.com' },
    { rootUrl: 'ftp://example.com' }, { maxDepth: 0 }, { maxDepth: 1.5 }, { maxDepth: '2' },
    { frequency: '00:00' }, { frequency: '12:60' }, { frequency: 'abc' },
    { documentExtractor: ' ' }, { pageResolver: 42 }, { unexpected: true },
  ])('POST /sites rechaza valores inválidos: %j', async invalid => {
    await request(app.getHttpServer()).post('/sites').send({ ...body, ...invalid }).expect(400);
    expect(sites.create).not.toHaveBeenCalled();
  });

  it('POST /sites rechaza un cuerpo sin campos requeridos', async () => {
    await request(app.getHttpServer()).post('/sites').send({}).expect(400);
    expect(sites.create).not.toHaveBeenCalled();
  });

  it.each(['00:01', '00:15', '02:30', '23:59', '24:00', '25:00', '100:30'])(
    'POST y PATCH aceptan el intervalo %s sin modificarlo', async frequency => {
      await request(app.getHttpServer()).post('/sites').send({ ...body, frequency }).expect(201);
      expect(sites.create).toHaveBeenCalledWith(expect.objectContaining({ frequency }), ownerId);
      await request(app.getHttpServer()).patch(`/sites/${id}`).send({ frequency }).expect(200);
      expect(sites.update).toHaveBeenCalledWith(id, expect.objectContaining({ frequency }), ownerId);
    },
  );

  it.each(['00:00', '000:00', '25:60', '-01:30', '2:30', '02:3', '02:30:00', ' 02:30 ', '02:30\n', '', '0 0 * * *', null, 150, '2400000000:00', '99999999999999999999:00'])(
    'POST y PATCH rechazan un intervalo inválido: %j', async frequency => {
      await request(app.getHttpServer()).post('/sites').send({ ...body, frequency }).expect(400);
      await request(app.getHttpServer()).patch(`/sites/${id}`).send({ frequency }).expect(400);
      expect(sites.create).not.toHaveBeenCalled();
      expect(sites.update).not.toHaveBeenCalled();
    },
  );

  it.each(['lastExecution', 'nextExecution', 'isRunning'])(
    'POST y PATCH no permiten controlar el campo interno %s', async field => {
      await request(app.getHttpServer()).post('/sites').send({ ...body, [field]: true }).expect(400);
      await request(app.getHttpServer()).patch(`/sites/${id}`).send({ [field]: true }).expect(400);
      expect(sites.create).not.toHaveBeenCalled();
      expect(sites.update).not.toHaveBeenCalled();
    },
  );

  it('PATCH /sites/:id recibe únicamente los campos enviados', async () => {
    await request(app.getHttpServer()).patch(`/sites/${id}`).send({ name: 'Nuevo' }).expect(200);
    expect(sites.update).toHaveBeenCalledWith(id, expect.objectContaining({ name: 'Nuevo' }), ownerId);
    expect(Object.keys(sites.update.mock.calls[0][1])).toEqual(['name']);
  });

  it.each([{ maxDepth: null }, { name: null }, { frequency: 'no' }, { maxDepth: 1.2 }, { extra: true }])(
    'PATCH /sites/:id rechaza %j', async invalid => {
      await request(app.getHttpServer()).patch(`/sites/${id}`).send(invalid).expect(400);
      expect(sites.update).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['/sites', 'findAll', []], [`/sites/${id}`, 'findOne', [id]],
  ] as const)('GET %s entrega los parámetros al servicio', async (url, method, args) => {
    await request(app.getHttpServer()).get(url).expect(200);
    expect(sites[method]).toHaveBeenCalledWith(...args, ownerId);
  });

  it('DELETE /sites/:id recibe el ID', async () => {
    await request(app.getHttpServer()).delete(`/sites/${id}`).send({ confirmationName: 'Noticias' }).expect(200);
    expect(sites.remove).toHaveBeenCalledWith(id, ownerId, 'Noticias');
  });

  it.each([
    [`/snapshots/site/${id}`, 'findBySite'], [`/snapshots/${id}`, 'findOne'],
  ] as const)('GET %s recibe el ID', async (url, method) => {
    await request(app.getHttpServer()).get(url).expect(200);
    expect(snapshots[method]).toHaveBeenCalledWith(id, ownerId);
  });

  it('POST /snapshots/mock-demo/:siteId recibe el ID', async () => {
    await request(app.getHttpServer()).post(`/snapshots/mock-demo/${id}`).expect(201);
    expect(snapshots.createMockRun).toHaveBeenCalledWith(id, ownerId);
  });

  it.each([
    ['', 1, 25], ['?page=2&limit=10', 2, 10], ['?limit=100', 1, 100],
  ])('GET documentos transforma paginación: %s', async (query, page, limit) => {
    await request(app.getHttpServer()).get(`/snapshots/${id}/documents${query}`).expect(200);
    expect(snapshots.findDocumentsBySnapshot).toHaveBeenCalledWith(id, ownerId, page, limit);
  });

  it.each(['page=0', 'page=-1', 'page=1.5', 'page=2abc', 'page=', 'page=null', 'limit=0', 'limit=101', 'limit=abc', 'page=1&page=2', 'extra=1'])(
    'GET documentos rechaza %s', async query => {
      await request(app.getHttpServer()).get(`/snapshots/${id}/documents?${query}`).expect(400);
      expect(snapshots.findDocumentsBySnapshot).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['get', '/sites/invalid'], ['patch', '/sites/invalid'], ['delete', '/sites/invalid'],
    ['get', '/snapshots/invalid'], ['get', '/snapshots/site/invalid'],
    ['get', '/snapshots/invalid/documents'], ['post', '/snapshots/mock-demo/invalid'],
  ] as const)('%s %s rechaza IDs inválidos antes de llamar al servicio', async (method, url) => {
    await request(app.getHttpServer())[method](url).send(method === 'patch' ? { name: 'Nuevo' } : undefined).expect(400);
    for (const mock of [...Object.values(sites), ...Object.values(snapshots)]) expect(mock).not.toHaveBeenCalled();
  });
});

describe('Protección HTTP de todos los endpoints', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController, SitesController, SnapshotsController],
      providers: [AppService, { provide: SitesService, useValue: {} }, { provide: SnapshotsService, useValue: {} }],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalGuards(new AuthGuard(new ConfigService({
      AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api',
    })));
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  afterAll(async () => { await app?.close(); });

  it.each([
    ['get', '/'], ['post', '/sites'], ['get', '/sites'], ['get', `/sites/${id}`],
    ['patch', `/sites/${id}`], ['delete', `/sites/${id}`],
    ['get', `/snapshots/site/${id}`], ['get', `/snapshots/${id}`],
    ['get', `/snapshots/${id}/documents`], ['post', `/snapshots/mock-demo/${id}`],
  ] as const)('%s %s requiere un token antes de procesar la entrada', async (method, url) => {
    await request(app.getHttpServer())[method](url).expect(401);
  });
});
