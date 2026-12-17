import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from '../auth/auth.guard.js';
import { Site } from '../schemas/site.schema.js';
import { Snapshot } from '../schemas/snapshot.schema.js';
import { ExtractedDocument } from '../schemas/extracted-document.schema.js';
import { SnapshotsModule } from './snapshots.module.js';
import { createValidationPipe } from '../common/validation.js';

vi.mock('jose', () => ({
  createRemoteJWKSet: vi.fn(() => ({})),
  jwtVerify: vi.fn(async (token: string) => {
    if (!['alice', 'bob', 'empty'].includes(token)) throw new Error('Invalid token');
    return { payload: { sub: `auth0|${token}` } };
  }),
}));

const siteA = new Types.ObjectId();
const siteB = new Types.ObjectId();
const missingSite = new Types.ObjectId();
const failedA = { _id: new Types.ObjectId(), siteId: siteA, status: 'FAILED', finishedAt: new Date('2026-12-16T12:00:00Z'), errorMessage: 'El sitio respondió con HTTP 403.' };
const olderA = { _id: new Types.ObjectId(), siteId: siteA, status: 'FAILED', finishedAt: new Date('2026-12-16T11:00:00Z') };
const failedB = { _id: new Types.ObjectId(), siteId: siteB, status: 'FAILED', finishedAt: new Date(), errorMessage: 'Bob privado' };
const completedA = { _id: new Types.ObjectId(), siteId: siteA, status: 'COMPLETED', finishedAt: new Date(), pageErrors: [{ url: '/bad', message: 'HTTP 404' }] };
const deleted = { _id: new Types.ObjectId(), siteId: missingSite, status: 'FAILED', finishedAt: new Date(), errorMessage: 'Sitio eliminado' };

describe('GET /snapshots/notifications: autenticación y aislamiento', () => {
  let app: INestApplication;
  const sites = { find: vi.fn() };
  const snapshots = { find: vi.fn() };
  let visibleSites: { _id: Types.ObjectId; name: string; ownerId: string; isDeleted?: boolean }[];
  const siteSelect = vi.fn();
  const snapshotSelect = vi.fn();
  const snapshotSort = vi.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [() => ({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api' })] }), SnapshotsModule],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    })
      .overrideProvider(getModelToken(Site.name)).useValue(sites)
      .overrideProvider(getModelToken(Snapshot.name)).useValue(snapshots)
      .overrideProvider(getModelToken(ExtractedDocument.name)).useValue({})
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    visibleSites = [{ _id: siteA, name: 'Sitio Alice', ownerId: 'auth0|alice' }, { _id: siteB, name: 'Sitio Bob', ownerId: 'auth0|bob' }];
    sites.find.mockImplementation((filter: { ownerId: string; isDeleted?: { $ne: boolean } }) => ({
      select: (fields: string) => { siteSelect(fields); return { exec: async () => visibleSites.filter(site => site.ownerId === filter.ownerId && (!filter.isDeleted || site.isDeleted !== filter.isDeleted.$ne)) }; },
    }));
    snapshots.find.mockImplementation((filter: { siteId: { $in: Types.ObjectId[] }; status: string }) => ({
      select: (fields: string) => { snapshotSelect(fields); return {
        sort: (sort: object) => { snapshotSort(sort); return {
          exec: async () => [failedA, olderA, failedB, completedA, deleted]
            .filter(snapshot => snapshot.status === filter.status && filter.siteId.$in.some(id => id.equals(snapshot.siteId)))
            .sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime()),
        }; },
      }; },
    }));
  });
  afterAll(async () => { await app.close(); });
  const get = (token = 'alice') => request(app.getHttpServer()).get('/snapshots/notifications').set('Authorization', `Bearer ${token}`);

  it('devuelve todos los fallos de la cuenta con metadata y sin documentos ni sitios ajenos', async () => {
    const response = await get().expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual([
      { id: String(failedA._id), siteId: String(siteA), siteName: 'Sitio Alice', failedAt: failedA.finishedAt.toISOString(), message: failedA.errorMessage },
      { id: String(olderA._id), siteId: String(siteA), siteName: 'Sitio Alice', failedAt: olderA.finishedAt.toISOString(), message: 'La corrida terminó con un fallo. Revisá el snapshot para más información.' },
    ]);
    expect(sites.find).toHaveBeenCalledWith({ ownerId: 'auth0|alice', isDeleted: { $ne: true } });
    expect(siteSelect).toHaveBeenCalledWith('_id name');
    expect(snapshots.find).toHaveBeenCalledWith({ siteId: { $in: [siteA] }, status: 'FAILED' });
    expect(snapshotSelect).toHaveBeenCalledWith('_id siteId finishedAt startedAt errorMessage');
    expect(snapshotSort).toHaveBeenCalledWith({ finishedAt: -1, _id: -1 });
  });

  it('otra cuenta recibe únicamente sus fallos', async () => {
    const response = await get('bob').expect(200);
    expect(response.body.map((item: { id: string }) => item.id)).toEqual([String(failedB._id)]);
  });

  it('cuentas sin sitios no consultan snapshots', async () => {
    await get('empty').expect(200, []);
    expect(snapshots.find).not.toHaveBeenCalled();
  });

  it('deja de mostrar los avisos de sitios eliminados', async () => {
    visibleSites = visibleSites.filter(site => !site._id.equals(siteA));
    await get().expect(200, []);
  });

  it('oculta los avisos cuando el sitio sigue almacenado pero está eliminado lógicamente', async () => {
    visibleSites[0].isDeleted = true;
    await get().expect(200, []);
    expect(visibleSites).toHaveLength(2);
    expect(snapshots.find).not.toHaveBeenCalled();
  });

  it.each([undefined, 'ss_invalid', 'Bearer invalid'])('rechaza credenciales %s sin consultar datos', async header => {
    const operation = request(app.getHttpServer()).get('/snapshots/notifications');
    if (header) operation.set('Authorization', header);
    await operation.expect(401);
    expect(sites.find).not.toHaveBeenCalled();
    expect(snapshots.find).not.toHaveBeenCalled();
  });

  it('no permite seleccionar otra cuenta mediante query parameters', async () => {
    const response = await request(app.getHttpServer()).get('/snapshots/notifications?ownerId=auth0%7Cbob').set('Authorization', 'Bearer alice').expect(200);
    expect(response.body.every((item: { siteId: string }) => item.siteId === String(siteA))).toBe(true);
    expect(sites.find).toHaveBeenCalledWith({ ownerId: 'auth0|alice', isDeleted: { $ne: true } });
  });
});
