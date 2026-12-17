import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { vi } from 'vitest';
import { AuthGuard } from '../auth/auth.guard.js';
import { createValidationPipe } from '../common/validation.js';
import { SitesService } from '../sites/sites.service.js';
import { SnapshotsService } from '../snapshot/snapshots.service.js';
import { SnapshotIndexService } from '../elasticsearch/snapshot-index.service.js';
import { CrawlerModule } from './crawler.module.js';

vi.mock('jose', () => ({
  createRemoteJWKSet: vi.fn(() => ({})),
  jwtVerify: vi.fn(async (token: string) => {
    if (token !== 'valid-token') throw new Error('Invalid token');
    return { payload: { sub: 'auth0|preview-user' } };
  }),
}));

const configuration = {
  name: 'Sitio de prueba sin guardar', rootUrl: 'https://example.com/',
  maxDepth: 2, frequency: '00:05', pageResolver: '', linkedPageFailurePolicy: 'FAILED',
  documentExtractor: 'function extract(request) { return [{ title: $("title").text(), url: request.url }]; }',
};
const targetUrl = (target: Parameters<typeof fetch>[0]) => target instanceof Request ? target.url : target.toString();

describe('POST /sites/test: HTTP sin MongoDB, scheduler ni Elasticsearch', () => {
  let app: INestApplication;
  const fetchMock = vi.fn<typeof fetch>();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [() => ({ AUTH0_DOMAIN: 'example.auth0.com', AUTH0_AUDIENCE: 'https://search-service-api' })] }), CrawlerModule],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockImplementation(async target => new Response(targetUrl(target) === configuration.rootUrl
      ? '<title>Raíz</title><a href="/child">Child</a><a href="https://other.com">External</a>'
      : '<title>Hija</title><a href="/too-deep">Too deep</a>'));
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(async () => { await app.close(); });
  const post = (body: object = configuration) => request(app.getHttpServer()).post('/sites/test').set('Authorization', 'Bearer valid-token').send(body);

  it('prueba los valores enviados y devuelve documentos completos, sin servicios de escritura', async () => {
    expect(() => app.get(SitesService)).toThrow();
    expect(() => app.get(SnapshotsService)).toThrow();
    expect(() => app.get(SnapshotIndexService)).toThrow();
    const response = await post().expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({
      status: 'COMPLETED', pagesVisited: 2, documentsExtracted: 2, pageErrors: [],
      documents: [
        { url: configuration.rootUrl, data: { title: 'Raíz', url: configuration.rootUrl } },
        { url: 'https://example.com/child', data: { title: 'Hija', url: 'https://example.com/child' } },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await post({ ...configuration, name: 'Cambios sin guardar', maxDepth: 1 }).expect(200).expect(response => {
      expect(response.body.pagesVisited).toBe(1);
    });
  });

  it.each([undefined, 'ss_invalid', 'Bearer invalid-token'])('rechaza credenciales %s antes de descargar', async header => {
    const operation = request(app.getHttpServer()).post('/sites/test').send(configuration);
    if (header) operation.set('Authorization', header);
    await operation.expect(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { maxDepth: 0 }, { frequency: '00:00' }, { rootUrl: 'invalid' },
    { ownerId: 'other-account' }, { linkedPageFailurePolicy: 'INVALID' }, { documentExtractor: ' ' },
  ])('valida configuración sin descargar: %j', async changes => {
    await post({ ...configuration, ...changes }).expect(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('respeta un resolver personalizado y lo omite en profundidad 1', async () => {
    const pageResolver = 'function pageResolver() { return ["/chosen"]; }';
    await post({ ...configuration, pageResolver }).expect(200);
    expect(fetchMock.mock.calls.map(call => targetUrl(call[0]))).toEqual([configuration.rootUrl, 'https://example.com/chosen']);
    await post({ ...configuration, maxDepth: 1, pageResolver: 'invalid script !!!' }).expect(200).expect(response => {
      expect(response.body.status).toBe('COMPLETED');
    });
  });

  it.each(['FAILED', 'COMPLETED'])('informa fallos de páginas enlazadas con política %s', async policy => {
    fetchMock.mockImplementation(async target => targetUrl(target) === configuration.rootUrl
      ? new Response('<a href="/bad"></a><a href="/good"></a>')
      : targetUrl(target).endsWith('/bad') ? new Response('', { status: 404 }) : new Response('<title>OK</title>'));
    const response = await post({ ...configuration, linkedPageFailurePolicy: policy }).expect(200);
    expect(response.body).toMatchObject({ status: policy, pagesVisited: 2, documentsExtracted: 2,
      pageErrors: [{ url: 'https://example.com/bad', message: 'El sitio respondió con HTTP 404.' }] });
    expect(response.body.documents).toHaveLength(2);
    expect(response.body.errorMessage !== undefined).toBe(policy === 'FAILED');
  });

  it('un fallo de raíz siempre devuelve una prueba fallida, sin documentos', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 403 }));
    const response = await post({ ...configuration, linkedPageFailurePolicy: 'COMPLETED' }).expect(200);
    expect(response.body).toMatchObject({ status: 'FAILED', pagesVisited: 0, documents: [], errorMessage: 'El sitio respondió con HTTP 403.' });
  });

  it('muestra errores del extractor y del resolver sin tratar los resultados vacíos como fallo', async () => {
    const response = await post({ ...configuration, documentExtractor: 'invalid !!!' }).expect(200);
    expect(response.body.status).toBe('FAILED');
    expect(response.body.errorMessage).toContain('Script Extractor inválido');
    await post({ ...configuration, pageResolver: 'function pageResolver() { return 1; }' }).expect(200).expect(response => {
      expect(response.body.status).toBe('FAILED');
      expect(response.body.errorMessage).toContain('Page Resolver inválido');
    });
    await post({ ...configuration, documentExtractor: 'function extract() { return []; }' }).expect(200).expect(response => {
      expect(response.body).toMatchObject({ status: 'COMPLETED', documents: [], documentsExtracted: 0 });
    });
  });
});
