import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Types } from 'mongoose';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from './auth/auth.guard.js';
import { createValidationPipe } from './common/validation.js';
import { Site } from './schemas/site.schema.js';
import { Snapshot } from './schemas/snapshot.schema.js';
import { ExtractedDocument } from './schemas/extracted-document.schema.js';
import { SitesController } from './sites/sites.controller.js';
import { SitesService } from './sites/sites.service.js';
import { SnapshotsController } from './snapshot/snapshots.controller.js';
import { SnapshotsService } from './snapshot/snapshots.service.js';

const keys = vi.hoisted(() => ({ resolve: undefined as unknown }));
vi.mock('jose', async (original) => ({
  ...await original<typeof import('jose')>(),
  createRemoteJWKSet: vi.fn(() => keys.resolve),
}));

// In-memory persistence adapter: real controllers, services, validation and JWT guard.
type Row = Record<string, unknown> & { _id: Types.ObjectId };
type Filter = Record<string, unknown>;
const alice = 'auth0|alice';
const bob = 'auth0|bob';
const siteA = new Types.ObjectId();
const siteB = new Types.ObjectId();
const legacySite = new Types.ObjectId();
const snapA = new Types.ObjectId();
const snapB = new Types.ObjectId();
const legacySnap = new Types.ObjectId();
const input = { name: 'Mi sitio', rootUrl: 'https://example.com', maxDepth: 1, frequency: '12:30', documentExtractor: 'function extract() { return []; }' };

function memoryModel() {
  let rows: Row[] = [];
  const matches = (row: Row, filter: Filter) => Object.entries(filter).every(([field, value]) => {
    if (value && typeof value === 'object' && '$ne' in value) return row[field] !== value.$ne;
    return String(row[field]) === String(value);
  });
  function query(result: unknown) {
    return {
      select() { return this; },
      sort() { return this; },
      skip(count: number) { if (Array.isArray(result)) result = result.slice(count); return this; },
      limit(count: number) { if (Array.isArray(result)) result = result.slice(0, count); return this; },
      exec: () => Promise.resolve(result),
    };
  }
  return class MemoryModel {
    private readonly row: Row;
    constructor(values: Filter) { this.row = { ...values, _id: new Types.ObjectId() }; }
    save() { rows.push(this.row); return Promise.resolve(this.row); }
    static seed(values: Row[]) { rows = values; }
    static all() { return rows; }
    static find(filter: Filter) { return query(rows.filter(row => matches(row, filter))); }
    static findOne(filter: Filter) { return query(rows.find(row => matches(row, filter)) ?? null); }
    static findById(id: string) { return this.findOne({ _id: id }); }
    static findOneAndUpdate(filter: Filter, update: { $set: Filter }) {
      const row = rows.find(item => matches(item, filter));
      if (row) Object.assign(row, update.$set);
      return query(row ?? null);
    }
    static findOneAndDelete(filter: Filter) {
      const row = rows.find(item => matches(item, filter));
      rows = rows.filter(item => item !== row);
      return query(row ?? null);
    }
    static countDocuments(filter: Filter) { return query(rows.filter(row => matches(row, filter)).length); }
    static create(values: Filter) { return new this(values).save(); }
  };
}

describe('Espacios personales: aislamiento HTTP entre dos usuarios', () => {
  let app: INestApplication;
  let tokens: Record<string, string>;
  const sites = memoryModel();
  const snapshots = memoryModel();
  const documents = memoryModel();

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    keys.resolve = createLocalJWKSet({ keys: [await exportJWK(pair.publicKey)] });
    tokens = {};
    for (const sub of [alice, bob]) {
      tokens[sub] = await new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setSubject(sub)
        .setIssuer('https://example.auth0.com/').setAudience('https://search-service-api')
        .setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);
    }
    const module = await Test.createTestingModule({
      controllers: [SitesController, SnapshotsController],
      providers: [SitesService, SnapshotsService,
        { provide: getModelToken(Site.name), useValue: sites },
        { provide: getModelToken(Snapshot.name), useValue: snapshots },
        { provide: getModelToken(ExtractedDocument.name), useValue: documents },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalGuards(new AuthGuard(new ConfigService({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api' })));
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    sites.seed([
      { ...input, _id: siteA, ownerId: alice }, { ...input, _id: siteB, ownerId: bob },
      { ...input, _id: legacySite },
    ]);
    snapshots.seed([{ _id: snapA, siteId: siteA }, { _id: snapB, siteId: siteB }, { _id: legacySnap, siteId: legacySite }]);
    documents.seed([
      { _id: new Types.ObjectId(), snapshotId: snapA, siteId: siteA, data: { private: 'Alice' } },
      { _id: new Types.ObjectId(), snapshotId: snapB, siteId: siteB, data: { private: 'Bob' } },
    ]);
  });
  afterAll(async () => { await app?.close(); });

  it.each([alice, bob])('lista solo los sitios del usuario %s', async user => {
    const response = await request(app.getHttpServer()).get('/sites').auth(tokens[user], { type: 'bearer' }).expect(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].ownerId).toBe(user);
  });

  it('asigna propietario desde el JWT al crear un sitio', async () => {
    const result = await request(app.getHttpServer()).post('/sites').auth(tokens[alice], { type: 'bearer' }).send(input).expect(201);
    expect(result.body.ownerId).toBe(alice);
    expect(result.body.isEnabled).toBe(true);
    const listing = await request(app.getHttpServer()).get('/sites').auth(tokens[bob], { type: 'bearer' }).expect(200);
    expect(listing.body).toHaveLength(1);
  });

  it('archiva atómicamente, lo quita del listado y conserva snapshots y documentos', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    const nextExecution = new Date('2026-12-20T14:00:00Z');
    Object.assign(stored, { isEnabled: true, isRunning: true, nextExecution });
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    expect(stored).toMatchObject({ isArchived: true, isEnabled: false, isRunning: true, nextExecution });
    await request(app.getHttpServer()).get('/sites').auth(tokens[alice], { type: 'bearer' }).expect(200, []);
    const archived = await request(app.getHttpServer()).get('/sites/archived').auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(archived.body.map((site: { _id: string }) => site._id)).toEqual([String(siteA)]);
    await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    const history = await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}/documents`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(history.body.total).toBe(1);
    expect(history.body.items[0].data).toEqual({ private: 'Alice' });
  });

  it('no permite Play, ni reactivar mediante isArchived, después de archivar', async () => {
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ isEnabled: true }).expect(409);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ isArchived: false, isEnabled: true }).expect(400);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ name: 'Archivado editado' }).expect(200);
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    expect(stored).toMatchObject({ isArchived: true, isEnabled: false });
  });

  it('archivar es idempotente y no permite acceder a sitios archivados ajenos', async () => {
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[bob], { type: 'bearer' }).expect(404);
    await request(app.getHttpServer()).get('/sites/archived').auth(tokens[bob], { type: 'bearer' }).expect(200, []);
    const stored = sites.all().find(row => row._id.equals(siteB))!;
    expect(stored.isArchived).not.toBe(true);
  });

  it('las rutas de archivado exigen autenticación y validan el ID', async () => {
    await request(app.getHttpServer()).get('/sites/archived').expect(401);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).expect(401);
    await request(app.getHttpServer()).post('/sites/invalid/archive').auth(tokens[alice], { type: 'bearer' }).expect(400);
  });

  it('desarchiva en Stop y conserva configuración, calendario e historial', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    const nextExecution = new Date('2026-12-20T14:00:00Z');
    const lastExecution = new Date('2026-12-19T14:00:00Z');
    Object.assign(stored, { isArchived: true, isEnabled: false, isRunning: true, nextExecution, lastExecution });
    const response = await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`)
      .auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(response.body).toMatchObject({ isArchived: false, isEnabled: false });
    expect(stored).toMatchObject({ ...input, isArchived: false, isEnabled: false, isRunning: true, nextExecution, lastExecution });
    await request(app.getHttpServer()).get('/sites/archived').auth(tokens[alice], { type: 'bearer' }).expect(200, []);
    const listing = await request(app.getHttpServer()).get('/sites').auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(listing.body.map((site: { _id: string }) => site._id)).toContain(siteA.toHexString());
    const history = await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}/documents`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(history.body.items[0].data).toEqual({ private: 'Alice' });
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ isEnabled: true }).expect(200);
    expect(stored.isEnabled).toBe(true);
  });

  it('un reintento de desarchivar no detiene un sitio ya restaurado y activado', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    Object.assign(stored, { isArchived: true, isEnabled: false });
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ isEnabled: true }).expect(200);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(stored).toMatchObject({ isArchived: false, isEnabled: true });
  });

  it('solo el propietario puede desarchivar', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    Object.assign(stored, { isArchived: true, isEnabled: false });
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`).auth(tokens[bob], { type: 'bearer' }).expect(404);
    expect(stored).toMatchObject({ isArchived: true, isEnabled: false });
    await request(app.getHttpServer()).post(`/sites/${new Types.ObjectId().toHexString()}/unarchive`).auth(tokens[alice], { type: 'bearer' }).expect(404);
  });

  it('desarchivar exige autenticación e ID válido', async () => {
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`).expect(401);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/unarchive`).set('Authorization', 'ss_invalid').expect(401);
    await request(app.getHttpServer()).post('/sites/invalid/unarchive').auth(tokens[alice], { type: 'bearer' }).expect(400);
  });

  it('Play/Stop se guarda solo en el sitio propio sin alterar su calendario', async () => {
    const nextExecution = new Date('2026-12-20T14:00:00Z');
    const lastExecution = new Date('2026-12-20T12:00:00Z');
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    Object.assign(stored, { nextExecution, lastExecution, isRunning: true });
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`)
      .auth(tokens[alice], { type: 'bearer' }).send({ isEnabled: false }).expect(200);
    expect(stored).toMatchObject({ isEnabled: false, nextExecution, lastExecution, isRunning: true });
    const listing = await request(app.getHttpServer()).get('/sites').auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(listing.body[0].isEnabled).toBe(false);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`)
      .auth(tokens[bob], { type: 'bearer' }).send({ isEnabled: true }).expect(404);
    expect(stored.isEnabled).toBe(false);
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`)
      .auth(tokens[alice], { type: 'bearer' }).send({ isEnabled: true }).expect(200);
    expect(stored).toMatchObject({ isEnabled: true, nextExecution, lastExecution, isRunning: true });
  });

  it.each([null, 'false', 'true', 0, 1, [], {}])('rechaza un estado Play/Stop inválido: %j', async isEnabled => {
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`)
      .auth(tokens[alice], { type: 'bearer' }).send({ isEnabled }).expect(400);
    expect(sites.all().find(row => row._id.equals(siteA))).not.toHaveProperty('isEnabled');
  });

  it.each(['post', 'patch'] as const)('%s no permite suplantar al propietario mediante el body', async method => {
    const url = method === 'post' ? '/sites' : `/sites/${siteA.toHexString()}`;
    await request(app.getHttpServer())[method](url).auth(tokens[alice], { type: 'bearer' })
      .send({ ...input, ownerId: bob }).expect(400);
    expect(sites.all().find(row => row._id.equals(siteA))?.ownerId).toBe(alice);
  });

  it.each([
    ['get', `/sites/${siteB.toHexString()}`], ['patch', `/sites/${siteB.toHexString()}`], ['delete', `/sites/${siteB.toHexString()}`],
    ['get', `/snapshots/site/${siteB.toHexString()}`], ['get', `/snapshots/${snapB.toHexString()}`],
    ['get', `/snapshots/${snapB.toHexString()}/documents`], ['post', `/snapshots/mock-demo/${siteB.toHexString()}`],
    ['get', `/sites/${legacySite.toHexString()}`], ['get', `/snapshots/${legacySnap.toHexString()}`],
    ['get', `/snapshots/${legacySnap.toHexString()}/documents`], ['post', `/snapshots/mock-demo/${legacySite.toHexString()}`],
  ] as const)('%s %s oculta recursos ajenos o sin propietario', async (method, url) => {
    await request(app.getHttpServer())[method](url).auth(tokens[alice], { type: 'bearer' })
      .send(method === 'patch' ? { name: 'Intrusión' } : method === 'delete' ? { confirmationName: input.name } : undefined).expect(404);
    expect(sites.all()).toHaveLength(3);
    expect(sites.all().find(row => row._id.equals(siteB))?.name).toBe(input.name);
    expect(snapshots.all()).toHaveLength(3);
    expect(documents.all()).toHaveLength(2);
  });

  it('permite consultar, editar y eliminar un sitio propio', async () => {
    await request(app.getHttpServer()).get(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    const updated = await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ name: 'Actualizado' }).expect(200);
    expect(updated.body.name).toBe('Actualizado');
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ confirmationName: 'Actualizado' }).expect(200);
    await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}/documents`).auth(tokens[alice], { type: 'bearer' }).expect(404);
  });

  it('la eliminación lógica conserva todos los registros y oculta el sitio y sus recursos', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    const originalSnapshots = [...snapshots.all()];
    const originalDocuments = [...documents.all()];
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' })
      .send({ confirmationName: input.name }).expect(200, { deleted: true });
    expect(sites.all()).toHaveLength(3);
    expect(stored).toMatchObject({ ...input, ownerId: alice, isDeleted: true, isArchived: true, isEnabled: false, deletedAt: expect.any(Date) });
    expect(snapshots.all()).toEqual(originalSnapshots);
    expect(documents.all()).toEqual(originalDocuments);
    await request(app.getHttpServer()).get('/sites').auth(tokens[alice], { type: 'bearer' }).expect(200, []);
    await request(app.getHttpServer()).get('/sites/archived').auth(tokens[alice], { type: 'bearer' }).expect(200, []);
    await expect(app.get(SitesService).findSearchSiteIds(alice)).resolves.toEqual([]);
    await expect(app.get(SnapshotsService).findFailureNotifications(alice)).resolves.toEqual([]);
    const attempts = [
      ['get', `/sites/${siteA.toHexString()}`, undefined],
      ['patch', `/sites/${siteA.toHexString()}`, { name: 'Recuperado' }],
      ['patch', `/sites/${siteA.toHexString()}`, { isEnabled: true }],
      ['post', `/sites/${siteA.toHexString()}/archive`, undefined],
      ['post', `/sites/${siteA.toHexString()}/unarchive`, undefined],
      ['delete', `/sites/${siteA.toHexString()}`, { confirmationName: input.name }],
      ['get', `/snapshots/site/${siteA.toHexString()}`, undefined],
      ['get', `/snapshots/${snapA.toHexString()}`, undefined],
      ['get', `/snapshots/${snapA.toHexString()}/documents`, undefined],
      ['post', `/snapshots/mock-demo/${siteA.toHexString()}`, undefined],
    ] as const;
    for (const [method, path, body] of attempts) {
      await request(app.getHttpServer())[method](path).auth(tokens[alice], { type: 'bearer' }).send(body).expect(404);
    }
    await request(app.getHttpServer()).patch(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' })
      .send({ isDeleted: false, deletedAt: null, isArchived: false }).expect(400);
    expect(stored.isDeleted).toBe(true);
    expect(snapshots.all()).toEqual(originalSnapshots);
    expect(documents.all()).toEqual(originalDocuments);
  });

  it('requiere archivar antes de eliminar y confirmar el nombre exacto', async () => {
    const stored = sites.all().find(row => row._id.equals(siteA))!;
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ confirmationName: input.name }).expect(409);
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send({ confirmationName: 'Nombre incorrecto' }).expect(400);
    expect(stored.isDeleted).not.toBe(true);
    await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(200);
  });

  it.each([{}, { confirmationName: '' }, { confirmationName: null }, { confirmationName: 42 }, { confirmationName: { $ne: null } }, { confirmationName: input.name, ownerId: bob }])('rechaza una confirmación inválida o campos extra: %j', async body => {
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).send(body).expect(400);
    expect(sites.all().find(row => row._id.equals(siteA))?.isDeleted).not.toBe(true);
  });

  it('la eliminación de un sitio archivado exige su propietario', async () => {
    await request(app.getHttpServer()).post(`/sites/${siteA.toHexString()}/archive`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    await request(app.getHttpServer()).delete(`/sites/${siteA.toHexString()}`).auth(tokens[bob], { type: 'bearer' }).send({ confirmationName: input.name }).expect(404);
    expect(sites.all().find(row => row._id.equals(siteA))?.isDeleted).not.toBe(true);
  });

  it('permite consultar snapshots y documentos propios, aislando conteo y paginación', async () => {
    const list = await request(app.getHttpServer()).get(`/snapshots/site/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(list.body).toHaveLength(1);
    await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    const result = await request(app.getHttpServer()).get(`/snapshots/${snapA.toHexString()}/documents?page=1&limit=1`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    expect(result.body.total).toBe(1);
    expect(result.body.items[0].data.private).toBe('Alice');
  });

  it('crea snapshots solo para sitios propios y conserva el aislamiento al consultarlos', async () => {
    const result = await request(app.getHttpServer()).post(`/snapshots/mock-demo/${siteA.toHexString()}`).auth(tokens[alice], { type: 'bearer' }).expect(201);
    const id = result.body.snapshot._id;
    await request(app.getHttpServer()).get(`/snapshots/${id}/documents`).auth(tokens[alice], { type: 'bearer' }).expect(200);
    await request(app.getHttpServer()).get(`/snapshots/${id}/documents`).auth(tokens[bob], { type: 'bearer' }).expect(404);
  });
});
