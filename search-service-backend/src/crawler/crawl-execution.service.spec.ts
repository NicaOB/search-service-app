import { Logger } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { vi } from 'vitest';
import { Site } from '../schemas/site.schema.js';
import { Snapshot, SnapshotStatus } from '../schemas/snapshot.schema.js';
import { ExtractedDocument } from '../schemas/extracted-document.schema.js';
import { CrawlExecutionModule } from './crawl-execution.module.js';
import { CrawlExecutionService } from './crawl-execution.service.js';
import { SitesService } from '../sites/sites.service.js';
import { SnapshotIndexService } from '../elasticsearch/snapshot-index.service.js';

type Row = Record<string, unknown> & { _id: Types.ObjectId };
const siteId = new Types.ObjectId().toHexString();
const ownerId = 'auth0|alice';
const url = 'https://example.com';
const script = `function extract(request, response) {
  return [{ title: $('title').text(), url: 'https://other.example.com', htmlLength: response.body.length }, { name: 'Otro' }];
}`;
const site = { _id: siteId, ownerId, rootUrl: url, documentExtractor: script, frequency: '02:30', maxDepth: 1, pageResolver: '', linkedPageFailurePolicy: 'FAILED' as 'FAILED' | 'COMPLETED' };
const query = (value: unknown) => ({ exec: () => Promise.resolve(value) });
const requestUrl = (target: Parameters<typeof fetch>[0]) => target instanceof Request ? target.url : target.toString();

describe('Ejecución real del crawler con persistencia simulada', () => {
  let module: TestingModule;
  let service: CrawlExecutionService;
  let rows: Row[];
  let documents: Record<string, unknown>[];
  let siteRecord: typeof site & { isEnabled?: boolean; isArchived?: boolean; isDeleted?: boolean; isRunning: boolean; lastExecution: Date | null; nextExecution: Date };
  const fetchMock = vi.fn<typeof fetch>();
  const logError = vi.fn();
  const logWarn = vi.fn();
  const sites = { findOne: vi.fn(), findOneAndUpdate: vi.fn(), updateOne: vi.fn() };
  const snapshotModel = { create: vi.fn(), findOneAndUpdate: vi.fn() };
  const documentModel = { create: vi.fn() };
  const indexing = { indexLatestSuccessful: vi.fn() };

  beforeAll(async () => {
    module = await Test.createTestingModule({ imports: [CrawlExecutionModule] })
      .overrideProvider(getModelToken(Site.name)).useValue(sites)
      .overrideProvider(getModelToken(Snapshot.name)).useValue(snapshotModel)
      .overrideProvider(getModelToken(ExtractedDocument.name)).useValue(documentModel)
      .overrideProvider(SnapshotIndexService).useValue(indexing)
      .compile();
    service = module.get(CrawlExecutionService);
  });
  beforeEach(() => {
    vi.resetAllMocks();
    indexing.indexLatestSuccessful.mockResolvedValue({ indexedDocuments: 2 });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(logError);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(logWarn);
    rows = [];
    documents = [];
    siteRecord = { ...site, isRunning: false, lastExecution: null, nextExecution: new Date(Date.now() + 9_000_000) };
    sites.findOne.mockImplementation((filter: Record<string, unknown>) => query(
      String(filter._id) === siteId && filter.ownerId === ownerId && !(filter.isDeleted && siteRecord.isDeleted) ? { ...siteRecord } : null,
    ));
    sites.findOneAndUpdate.mockImplementation((filter: Record<string, unknown>, update: { $set: Record<string, unknown> }) => {
      const due = filter.nextExecution as { $lte: Date } | undefined;
      if (String(filter._id) !== siteId || filter.ownerId !== ownerId || siteRecord.isRunning ||
          (filter.isEnabled && siteRecord.isEnabled === false) ||
          (filter.isArchived && siteRecord.isArchived === true) ||
          (filter.isDeleted && siteRecord.isDeleted === true) ||
          filter.frequency !== siteRecord.frequency || (due && siteRecord.nextExecution > due.$lte)) return query(null);
      Object.assign(siteRecord, update.$set);
      return query({ ...siteRecord });
    });
    sites.updateOne.mockImplementation((filter: Record<string, unknown>, update: { $set: Record<string, unknown> }) => {
      const matches = String(filter._id) === siteId && filter.ownerId === ownerId && siteRecord.isRunning &&
        (filter.lastExecution as Date).getTime() === siteRecord.lastExecution?.getTime();
      if (matches) Object.assign(siteRecord, update.$set);
      return query({ matchedCount: matches ? 1 : 0 });
    });
    snapshotModel.create.mockImplementation((values: Record<string, unknown>) => {
      const row = { ...values, _id: new Types.ObjectId() };
      rows.push(row);
      return Promise.resolve(row);
    });
    snapshotModel.findOneAndUpdate.mockImplementation((filter: Record<string, unknown>, update: { $set: Record<string, unknown> }) => {
      const row = rows.find(item => String(item._id) === String(filter._id) && item.status === filter.status);
      if (row) Object.assign(row, update.$set);
      return query(row ?? null);
    });
    documentModel.create.mockImplementation((values: Record<string, unknown>) => {
      documents.push(values);
      return Promise.resolve(values);
    });
    fetchMock.mockResolvedValue(new Response('<title>Noticias</title>'));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });
  afterAll(async () => { await module.close(); });

  it('un archivado entre consulta y reserva impide descargar o crear snapshots', async () => {
    const read = sites.findOne.getMockImplementation()!;
    sites.findOne.mockImplementation(filter => {
      const result = read(filter);
      // Simulate a concurrent archive while a scheduled job is reserving the site.
      siteRecord.isArchived = true;
      return result;
    });
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(snapshotModel.create).not.toHaveBeenCalled();
    expect(sites.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ isArchived: { $ne: true } });
  });

  it('una eliminación lógica concurrente impide reservar el sitio aunque se haya leído antes', async () => {
    const read = sites.findOne.getMockImplementation()!;
    sites.findOne.mockImplementation(filter => {
      const result = read(filter);
      siteRecord.isDeleted = true;
      return result;
    });
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(snapshotModel.create).not.toHaveBeenCalled();
    expect(sites.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ isDeleted: { $ne: true } });
  });

  it('archivar durante una corrida deja terminar el trabajo sin reactivarlo al liberar', async () => {
    fetchMock.mockImplementation(async () => {
      siteRecord.isArchived = true;
      siteRecord.isEnabled = false;
      return new Response('<title>Finalizada</title>');
    });
    await service.crawlSite(siteId, ownerId);
    expect(siteRecord).toMatchObject({ isArchived: true, isEnabled: false, isRunning: false });
    expect(rows[0].status).toBe(SnapshotStatus.COMPLETED);
  });

  it('recorre por niveles sin duplicados, ciclos ni dominios externos', async () => {
    siteRecord.maxDepth = 2;
    fetchMock.mockImplementation(async target => new Response(requestUrl(target) === url + '/'
      ? '<a href="/a#one"></a><a href="/a#two"></a><a href="/b"></a><a href="https://other.com"></a>'
      : '<a href="/"></a><a href="/too-deep"></a>'));
    await service.crawlSite(siteId, ownerId);
    expect(fetchMock.mock.calls.map(call => requestUrl(call[0]))).toEqual([url + '/', url + '/a', url + '/b']);
    expect(rows[0]).toMatchObject({ status: SnapshotStatus.COMPLETED, pagesVisited: 3, documentsExtracted: 6 });
    expect(documents.map(doc => doc.url)).toContain(url + '/a');
  });

  it('ignora el resolver a profundidad 1', async () => {
    siteRecord.pageResolver = 'throw new Error("No ejecutar");';
    await service.crawlSite(siteId, ownerId);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('usa el resolver personalizado y sigue hasta el nivel 3', async () => {
    siteRecord.maxDepth = 3;
    fetchMock.mockImplementation(async () => new Response('<title>Noticias</title>'));
    siteRecord.pageResolver = 'function pageResolver(request) { return request.url.endsWith("/a") ? ["/b"] : ["/a"]; }';
    await service.crawlSite(siteId, ownerId);
    expect(fetchMock.mock.calls.map(call => requestUrl(call[0]))).toEqual([url + '/', url + '/a', url + '/b']);
  });

  it.each(['FAILED', 'COMPLETED'] as const)('continúa tras fallos y aplica política %s al indexar', async policy => {
    siteRecord.maxDepth = 2;
    siteRecord.linkedPageFailurePolicy = policy;
    fetchMock.mockImplementation(async target => {
      if (requestUrl(target).endsWith('/bad')) return new Response('', { status: 403 });
      return new Response(requestUrl(target) === url + '/' ? '<a href="/bad"></a><a href="/ok"></a>' : '<title>OK</title>');
    });
    const execution = service.crawlSite(siteId, ownerId);
    if (policy === 'FAILED') await expect(execution).rejects.toThrow('páginas enlazadas');
    else await expect(execution).resolves.toMatchObject({ status: SnapshotStatus.COMPLETED });
    expect(rows[0]).toMatchObject({ status: policy, pagesVisited: 2, documentsExtracted: 4, pageErrors: [{ url: url + '/bad', message: 'El sitio respondió con HTTP 403.' }] });
    expect(indexing.indexLatestSuccessful).toHaveBeenCalledTimes(policy === 'COMPLETED' ? 1 : 0);
    expect(siteRecord.isRunning).toBe(false);
  });

  it('no sigue redirecciones hacia otro dominio', async () => {
    siteRecord.linkedPageFailurePolicy = 'COMPLETED';
    fetchMock.mockResolvedValue(new Response('', { status: 302, headers: { location: 'https://other.com/' } }));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toThrow('dominio externo');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(indexing.indexLatestSuccessful).not.toHaveBeenCalled();
  });

  it('resuelve enlaces relativos desde la URL final tras una redirección', async () => {
    siteRecord.maxDepth = 2;
    fetchMock.mockImplementation(async target => {
      const address = requestUrl(target);
      if (address === url + '/') return new Response('', { status: 302, headers: { location: '/catalog/' } });
      return new Response(address === url + '/catalog/' ? '<a href="item"></a>' : '<title>Item</title>');
    });
    await service.crawlSite(siteId, ownerId);
    expect(fetchMock.mock.calls.map(call => requestUrl(call[0]))).toEqual([url + '/', url + '/catalog/', url + '/catalog/item']);
    expect(documents[0].url).toBe(url + '/catalog/');
  });

  it('un error de guardado no puede convertirse en Completado por la política', async () => {
    siteRecord.linkedPageFailurePolicy = 'COMPLETED';
    documentModel.create.mockRejectedValue(new Error('Mongo no disponible'));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toThrow('Mongo no disponible');
    expect(rows[0].status).toBe(SnapshotStatus.FAILED);
    expect(indexing.indexLatestSuccessful).not.toHaveBeenCalled();
  });

  it('crea RUNNING antes de descargar, guarda datos y finaliza COMPLETED', async () => {
    fetchMock.mockImplementation(() => {
      expect(siteRecord.isRunning).toBe(true);
      expect(siteRecord.lastExecution).toEqual(rows[0].startedAt);
      expect(siteRecord.nextExecution.getTime()).toBe(siteRecord.lastExecution!.getTime() + 9_000_000);
      expect(rows[0]).toMatchObject({ status: SnapshotStatus.RUNNING, pagesVisited: 0, documentsExtracted: 0, startedAt: expect.any(Date) });
      expect(rows[0]).not.toHaveProperty('finishedAt');
      return Promise.resolve(new Response('<title>Noticias</title>'));
    });
    const result = await service.crawlSite(siteId, ownerId);
    expect(result).toMatchObject({ status: SnapshotStatus.COMPLETED, pagesVisited: 1, documentsExtracted: 2,
      startedAt: expect.any(Date), finishedAt: expect.any(Date) });
    expect(result.siteId).toEqual(new Types.ObjectId(siteId));
    expect(result.title).toMatch(/^snapshot-/);
    expect(documents).toHaveLength(2);
    expect(documents[0]).toMatchObject({ siteId: new Types.ObjectId(siteId), snapshotId: result._id, url,
      data: { title: 'Noticias', url: 'https://other.example.com', htmlLength: 23 } });
    expect(documents[1].data).toEqual({ name: 'Otro' });
    expect(result).not.toHaveProperty('errorMessage');
    expect(indexing.indexLatestSuccessful).toHaveBeenCalledWith(siteId, ownerId);
    expect(siteRecord.isRunning).toBe(false);
    expect(sites.updateOne.mock.calls[0][0]).toEqual({
      _id: new Types.ObjectId(siteId), ownerId, isRunning: true, lastExecution: result.startedAt,
    });
  });

  it('no descarga ni crea snapshots para un sitio ajeno o inexistente', async () => {
    await expect(service.crawlSite(siteId, 'auth0|bob')).rejects.toMatchObject({ status: 404 });
    await expect(service.crawlSite(new Types.ObjectId().toHexString(), ownerId)).rejects.toMatchObject({ status: 404 });
    expect(snapshotModel.create).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('completa con cero documentos si el extractor devuelve []', async () => {
    siteRecord.documentExtractor = 'function extract() { return []; }';
    const result = await service.crawlSite(siteId, ownerId);
    expect(result).toMatchObject({ status: SnapshotStatus.COMPLETED, pagesVisited: 1, documentsExtracted: 0 });
    expect(documentModel.create).not.toHaveBeenCalled();
  });

  it('registra FAILED si falla la descarga y propaga el error', async () => {
    fetchMock.mockRejectedValue(new Error('Connection failed'));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 502 });
    expect(rows[0]).toMatchObject({ status: SnapshotStatus.FAILED, pagesVisited: 0, documentsExtracted: 0,
      finishedAt: expect.any(Date), errorMessage: expect.any(String) });
    expect(documentModel.create).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalled();
    expect(indexing.indexLatestSuccessful).not.toHaveBeenCalled();
  });

  it('registra FAILED con una página visitada si falla el extractor', async () => {
    siteRecord.documentExtractor = 'function extract() { throw new Error("Error del extractor"); }';
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 400 });
    expect(rows[0]).toMatchObject({ status: SnapshotStatus.FAILED, pagesVisited: 1, documentsExtracted: 0,
      errorMessage: expect.stringContaining('Error del extractor') });
    expect(documentModel.create).not.toHaveBeenCalled();
  });

  it('conserva y cuenta los documentos guardados antes de un fallo de persistencia', async () => {
    const failure = new Error('No se pudo guardar el segundo documento');
    documentModel.create.mockImplementationOnce((values: Record<string, unknown>) => {
      documents.push(values);
      return Promise.resolve(values);
    }).mockRejectedValueOnce(failure);
    await expect(service.crawlSite(siteId, ownerId)).rejects.toBe(failure);
    expect(rows[0]).toMatchObject({ status: SnapshotStatus.FAILED, pagesVisited: 1, documentsExtracted: 1, errorMessage: failure.message });
    expect(documents).toHaveLength(1);
  });

  it('no descarga si falla la creación del snapshot', async () => {
    snapshotModel.create.mockRejectedValue(new Error('Mongo no disponible'));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toThrow('Mongo no disponible');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(rows).toHaveLength(0);
    expect(siteRecord.isRunning).toBe(false);
  });

  it('marca FAILED si falla la confirmación final del snapshot', async () => {
    snapshotModel.findOneAndUpdate.mockImplementationOnce(() => ({ exec: () => Promise.reject(new Error('Error al completar')) }));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toThrow('Error al completar');
    expect(rows[0]).toMatchObject({ status: SnapshotStatus.FAILED, documentsExtracted: 2, errorMessage: 'Error al completar' });
  });

  it('conserva el error original y registra el fallo si tampoco puede actualizar FAILED', async () => {
    fetchMock.mockRejectedValue(new Error('HTTP unavailable'));
    snapshotModel.findOneAndUpdate.mockImplementation(() => ({ exec: () => Promise.reject(new Error('Mongo unavailable')) }));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 502 });
    expect(logError).toHaveBeenCalledTimes(2);
    expect(rows[0].status).toBe(SnapshotStatus.RUNNING);
  });

  it('cada ejecución genera un snapshot independiente', async () => {
    await service.crawlSite(siteId, ownerId);
    fetchMock.mockResolvedValue(new Response('<title>Actualizado</title>'));
    await service.crawlSite(siteId, ownerId);
    expect(rows).toHaveLength(2);
    expect(rows[0]._id.equals(rows[1]._id)).toBe(false);
    expect(documents).toHaveLength(4);
  });

  it('un fallo de Elasticsearch no reescribe COMPLETED ni pierde documentos o bloqueo', async () => {
    indexing.indexLatestSuccessful.mockImplementation(() => {
      expect(rows[0].status).toBe(SnapshotStatus.COMPLETED);
      expect(siteRecord.isRunning).toBe(true);
      return Promise.reject(new Error('Elasticsearch no disponible'));
    });
    await expect(service.crawlSite(siteId, ownerId)).resolves.toMatchObject({ status: SnapshotStatus.COMPLETED });
    expect(documents).toHaveLength(2);
    expect(siteRecord.isRunning).toBe(false);
    expect(logWarn).toHaveBeenCalledTimes(1);
    expect(logError).not.toHaveBeenCalled();
    expect(snapshotModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it('dos intentos simultáneos generan una sola ejecución y el perdedor no libera el bloqueo', async () => {
    let finishDownload!: (response: Response) => void;
    let startedDownload!: () => void;
    const started = new Promise<void>(resolve => { startedDownload = resolve; });
    const download = new Promise<Response>(resolve => { finishDownload = resolve; });
    fetchMock.mockImplementation(() => { startedDownload(); return download; });
    const attempts = Promise.allSettled([service.crawlSite(siteId, ownerId), service.crawlSite(siteId, ownerId)]);
    await started;
    expect(siteRecord.isRunning).toBe(true);
    expect(rows).toHaveLength(1);
    expect(sites.updateOne).not.toHaveBeenCalled();
    // Even if its next date has passed, a running job must keep its reservation.
    siteRecord.nextExecution = new Date(0);
    await expect(service.crawlSite(siteId, ownerId, true)).rejects.toMatchObject({ status: 409 });
    expect(siteRecord.isRunning).toBe(true);
    finishDownload(new Response('<title>Noticias</title>'));
    const outcomes = await attempts;
    expect(outcomes.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.filter(item => item.status === 'rejected')).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sites.updateOne).toHaveBeenCalledTimes(1);
    expect(siteRecord.isRunning).toBe(false);
  });

  it('la reserva programada no permite un sitio que todavía no está pendiente', async () => {
    await expect(service.crawlSite(siteId, ownerId, true)).rejects.toMatchObject({ status: 409 });
    expect(siteRecord.lastExecution).toBeNull();
    expect(siteRecord.isRunning).toBe(false);
    expect(rows).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sites.updateOne).not.toHaveBeenCalled();
  });

  it.each([false, true])('Stop impide reservar tanto manualmente como desde scheduler (onlyIfDue=%s)', async onlyIfDue => {
    siteRecord.isEnabled = false;
    siteRecord.nextExecution = new Date(0);
    await expect(service.crawlSite(siteId, ownerId, onlyIfDue)).rejects.toMatchObject({ status: 409 });
    expect(sites.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ isEnabled: { $ne: false } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(rows).toHaveLength(0);
    expect(sites.updateOne).not.toHaveBeenCalled();
  });

  it('Stop aplicado después de leer el sitio también impide obtener la reserva', async () => {
    sites.findOne.mockImplementation(() => {
      const beforeStop = { ...siteRecord, isEnabled: true };
      siteRecord.isEnabled = false;
      return query(beforeStop);
    });
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Stop durante una ejecución la deja finalizar y no se pierde al liberar el bloqueo', async () => {
    fetchMock.mockImplementation(() => {
      siteRecord.isEnabled = false;
      return Promise.resolve(new Response('<title>Noticias</title>'));
    });
    await expect(service.crawlSite(siteId, ownerId)).resolves.toMatchObject({ status: SnapshotStatus.COMPLETED });
    expect(siteRecord.isEnabled).toBe(false);
    expect(siteRecord.isRunning).toBe(false);
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(rows).toHaveLength(1);
  });

  it('reactivar un sitio vencido permite ejecutarlo desde la siguiente revisión', async () => {
    siteRecord.isEnabled = false;
    siteRecord.nextExecution = new Date(0);
    await expect(service.crawlSite(siteId, ownerId, true)).rejects.toMatchObject({ status: 409 });
    siteRecord.isEnabled = true;
    await expect(service.crawlSite(siteId, ownerId, true)).resolves.toMatchObject({ status: SnapshotStatus.COMPLETED });
  });

  it('calcula desde el inicio real y no desde una fecha pendiente atrasada', async () => {
    vi.useFakeTimers();
    const now = new Date('2026-11-23T14:00:00Z');
    vi.setSystemTime(now);
    siteRecord.nextExecution = new Date('2026-11-20T10:00:00Z');
    const result = await service.crawlSite(siteId, ownerId, true);
    expect(result.startedAt).toEqual(now);
    expect(siteRecord.lastExecution).toEqual(now);
    expect(siteRecord.nextExecution).toEqual(new Date('2026-11-23T16:30:00Z'));
    expect(sites.findOneAndUpdate.mock.calls[0][0]).toMatchObject({
      isRunning: { $ne: true }, frequency: '02:30', nextExecution: { $lte: now },
    });
  });

  it('rechaza una reserva si cambió la frecuencia entre lectura y escritura', async () => {
    sites.findOneAndUpdate.mockReturnValue(query(null));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(rows).toHaveLength(0);
    expect(sites.updateOne).not.toHaveBeenCalled();
  });

  it('conserva la nueva programación si se edita mientras está trabajando', async () => {
    const newDate = new Date('2026-12-01T00:00:00Z');
    fetchMock.mockImplementation(() => {
      siteRecord.frequency = '48:00';
      siteRecord.nextExecution = newDate;
      return Promise.resolve(new Response('<title>Noticias</title>'));
    });
    await service.crawlSite(siteId, ownerId);
    expect(siteRecord.frequency).toBe('48:00');
    expect(siteRecord.nextExecution).toEqual(newDate);
    expect(siteRecord.isRunning).toBe(false);
    expect(sites.updateOne.mock.calls[0][1]).toEqual({ $set: { isRunning: false } });
  });

  it('una liberación anterior no borra el bloqueo de una ejecución más reciente', async () => {
    const start = new Date('2026-11-23T14:00:00.001Z');
    siteRecord.isRunning = true;
    siteRecord.lastExecution = new Date(start.getTime() + 1);
    await module.get(SitesService).releaseExecution(siteId, ownerId, start);
    expect(siteRecord.isRunning).toBe(true);
  });

  it('libera el sitio tras un fallo y permite volver a ejecutarlo', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Sin conexión'));
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 502 });
    expect(siteRecord.isRunning).toBe(false);
    fetchMock.mockResolvedValue(new Response('<title>Recuperado</title>'));
    await expect(service.crawlSite(siteId, ownerId)).resolves.toMatchObject({ status: SnapshotStatus.COMPLETED });
    expect(rows).toHaveLength(2);
  });

  it('informa si falla liberar un trabajo completado y deja registrado el problema', async () => {
    const failure = new Error('Error liberando sitio');
    sites.updateOne.mockReturnValue({ exec: () => Promise.reject(failure) });
    await expect(service.crawlSite(siteId, ownerId)).rejects.toBe(failure);
    expect(rows[0].status).toBe(SnapshotStatus.COMPLETED);
    expect(siteRecord.isRunning).toBe(true);
    expect(logError).toHaveBeenCalled();
  });

  it('preserva el error del crawler si además falla la liberación', async () => {
    fetchMock.mockRejectedValue(new Error('Sin conexión'));
    sites.updateOne.mockReturnValue({ exec: () => Promise.reject(new Error('Error liberando sitio')) });
    await expect(service.crawlSite(siteId, ownerId)).rejects.toMatchObject({ status: 502 });
    expect(rows[0].status).toBe(SnapshotStatus.FAILED);
    expect(siteRecord.isRunning).toBe(true);
    expect(logError).toHaveBeenCalledTimes(2);
  });
});
