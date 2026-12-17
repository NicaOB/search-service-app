import { Logger, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { vi } from 'vitest';
import { ElasticsearchService } from './elasticsearch.service.js';
import { SnapshotIndexService } from './snapshot-index.service.js';
import { SnapshotsService } from '../snapshot/snapshots.service.js';
import { buildSearchText } from './search-text.js';

const siteId = new Types.ObjectId().toHexString();
const snapshotId = new Types.ObjectId();
const ownerId = 'auth0|alice';
const alias = `search-service-site-${siteId}`;
const oldIndex = `search-service-documents-${siteId}-${new Types.ObjectId().toHexString()}-old`;
const snapshot = { _id: snapshotId };
const input = { _id: new Types.ObjectId(), url: 'https://example.com', data: {
  title: 'Auto', description: 'Color rojo', price: 18, nested: { tags: ['nuevo', true] }, ownerId: 'fake-owner',
} };

describe('Indexación del último snapshot exitoso', () => {
  let service: SnapshotIndexService;
  const snapshots = { findLatestSuccessful: vi.fn(), findDocumentsForIndexing: vi.fn() };
  const client = { bulk: vi.fn(), indices: {
    getAlias: vi.fn(), create: vi.fn(), refresh: vi.fn(), updateAliases: vi.fn(), delete: vi.fn(),
  } };
  const elasticsearch = { getClient: vi.fn(() => client) };
  const warn = vi.fn();
  beforeAll(async () => {
    const module = await Test.createTestingModule({ providers: [SnapshotIndexService,
      { provide: SnapshotsService, useValue: snapshots }, { provide: ElasticsearchService, useValue: elasticsearch },
    ] }).compile();
    service = module.get(SnapshotIndexService);
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(warn);
    snapshots.findLatestSuccessful.mockReset().mockResolvedValue(snapshot);
    snapshots.findDocumentsForIndexing.mockReset().mockResolvedValue([input]);
    client.indices.getAlias.mockReset().mockResolvedValue({ [oldIndex]: {} });
    client.indices.create.mockReset().mockResolvedValue({ acknowledged: true });
    client.bulk.mockReset().mockResolvedValue({ errors: false });
    client.indices.refresh.mockReset().mockResolvedValue({ _shards: { failed: 0 } });
    client.indices.updateAliases.mockReset().mockResolvedValue({ acknowledged: true, errors: false });
    client.indices.delete.mockReset().mockResolvedValue({ acknowledged: true });
  });
  afterEach(() => vi.restoreAllMocks());

  it('guarda data completa con metadata propia, texto buscable y publicación atómica', async () => {
    const result = await service.indexLatestSuccessful(siteId, ownerId);
    expect(result).toEqual({ snapshotId: snapshotId.toHexString(), indexedDocuments: 1, alias });
    expect(snapshots.findLatestSuccessful).toHaveBeenCalledWith(siteId, ownerId);
    expect(snapshots.findDocumentsForIndexing).toHaveBeenCalledWith(siteId, snapshotId.toHexString());
    const index = client.indices.create.mock.calls[0][0].index as string;
    expect(index).toMatch(new RegExp(`^search-service-documents-${siteId}-${snapshotId.toHexString()}-[a-f0-9]{8}$`));
    expect(client.bulk.mock.calls[0][0]).toEqual({ index, operations: [
      { index: { _id: input._id.toHexString() } },
      { ownerId, siteId, snapshotId: snapshotId.toHexString(), documentId: input._id.toHexString(),
        url: input.url, data: input.data, searchText: 'Auto Color rojo 18 nuevo true fake-owner' },
    ] });
    expect(client.indices.create.mock.calls[0][0].mappings.properties.data).toEqual({ type: 'object', enabled: false });
    expect(client.indices.updateAliases).toHaveBeenCalledWith({ actions: [
      { remove: { index: oldIndex, alias, must_exist: true } },
      { add: { index, alias, filter: { term: { ownerId } } } },
    ] });
    expect(client.indices.refresh.mock.invocationCallOrder[0]).toBeLessThan(client.indices.updateAliases.mock.invocationCallOrder[0]);
    expect(client.indices.updateAliases.mock.invocationCallOrder[0]).toBeLessThan(client.indices.delete.mock.invocationCallOrder[0]);
    expect(client.indices.delete).toHaveBeenCalledWith({ index: [oldIndex] });
  });

  it('crea el primer alias cuando todavía no existe', async () => {
    client.indices.getAlias.mockRejectedValue(Object.assign(new Error('Not found'), { statusCode: 404 }));
    await service.indexLatestSuccessful(siteId, ownerId);
    expect(client.indices.updateAliases.mock.calls[0][0].actions).toHaveLength(1);
    expect(client.indices.delete).not.toHaveBeenCalled();
  });

  it('un snapshot exitoso vacío publica cero documentos y retira los resultados anteriores', async () => {
    snapshots.findDocumentsForIndexing.mockResolvedValue([]);
    await expect(service.indexLatestSuccessful(siteId, ownerId)).resolves.toHaveProperty('indexedDocuments', 0);
    expect(client.bulk).not.toHaveBeenCalled();
    expect(client.indices.updateAliases).toHaveBeenCalledTimes(1);
    expect(client.indices.delete).toHaveBeenCalledWith({ index: [oldIndex] });
  });

  it('procesa documentos en lotes de hasta 500', async () => {
    snapshots.findDocumentsForIndexing.mockResolvedValue(Array.from({ length: 501 }, () => ({ ...input, _id: new Types.ObjectId() })));
    await service.indexLatestSuccessful(siteId, ownerId);
    expect(client.bulk).toHaveBeenCalledTimes(2);
    expect(client.bulk.mock.calls[0][0].operations).toHaveLength(1000);
    expect(client.bulk.mock.calls[1][0].operations).toHaveLength(2);
  });

  it.each(['bulk-error', 'bulk-exception', 'refresh'])(
    'un fallo de preparación conserva el alias anterior y solo limpia el índice nuevo: %s', async stage => {
      if (stage === 'bulk-error') client.bulk.mockResolvedValue({ errors: true });
      if (stage === 'bulk-exception') client.bulk.mockRejectedValue(new Error('Transport failure'));
      if (stage === 'refresh') client.indices.refresh.mockRejectedValue(new Error('Refresh failure'));
      await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
      expect(client.indices.updateAliases).not.toHaveBeenCalled();
      expect(client.indices.delete).toHaveBeenCalledWith({ index: client.indices.create.mock.calls[0][0].index });
      expect(client.indices.delete).not.toHaveBeenCalledWith({ index: [oldIndex] });
    },
  );

  it('no borra índices si falla la creación o la lectura de alias', async () => {
    client.indices.create.mockRejectedValue(new Error('Create failed'));
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.delete).not.toHaveBeenCalled();
    client.indices.getAlias.mockRejectedValue(new Error('Authorization failed'));
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.create).toHaveBeenCalledTimes(1);
  });

  it('un timeout de publicación no elimina un índice que podría haber quedado publicado', async () => {
    client.indices.updateAliases.mockRejectedValue(new Error('Timeout'));
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.delete).not.toHaveBeenCalled();
  });

  it('no publica si refresh responde con shards fallidos aunque el HTTP sea exitoso', async () => {
    client.indices.refresh.mockResolvedValue({ _shards: { failed: 1 } });
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.updateAliases).not.toHaveBeenCalled();
  });

  it('comprueba errores de las acciones del alias, no solo acknowledged', async () => {
    client.indices.updateAliases.mockResolvedValue({ acknowledged: true, errors: true });
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.delete).not.toHaveBeenCalled();
  });

  it('no publica si apareció un snapshot exitoso más nuevo', async () => {
    snapshots.findLatestSuccessful.mockResolvedValueOnce(snapshot).mockResolvedValueOnce({ _id: new Types.ObjectId() });
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(client.indices.updateAliases).not.toHaveBeenCalled();
  });

  it('no procesa sitios ajenos ni sitios sin snapshots exitosos', async () => {
    snapshots.findLatestSuccessful.mockResolvedValueOnce(null);
    await expect(service.indexLatestSuccessful(siteId, ownerId)).resolves.toBeNull();
    snapshots.findLatestSuccessful.mockRejectedValueOnce(new NotFoundException());
    await expect(service.indexLatestSuccessful(siteId, 'auth0|bob')).rejects.toMatchObject({ status: 404 });
    expect(elasticsearch.getClient).not.toHaveBeenCalled();
  });

  it('mantiene publicado el resultado aunque falle limpiar los índices anteriores', async () => {
    client.indices.delete.mockRejectedValue(new Error('Delete failed'));
    await expect(service.indexLatestSuccessful(siteId, ownerId)).resolves.toHaveProperty('indexedDocuments', 1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('no altera índices que no pertenezcan al prefijo del sitio', async () => {
    client.indices.getAlias.mockResolvedValue({ 'unrelated-index': {} });
    await expect(service.indexLatestSuccessful(siteId, ownerId)).rejects.toMatchObject({ status: 503 });
    expect(client.indices.create).not.toHaveBeenCalled();
    expect(client.indices.delete).not.toHaveBeenCalled();
  });
});

describe('Texto de búsqueda de documentos JSON', () => {
  it('incluye valores anidados, arreglos, números y booleanos sin indexar nombres de campos', () => {
    expect(buildSearchText({ titulo: 'Auto', detalle: { color: 'rojo', stock: 0 }, tags: ['nuevo', false], empty: null }))
      .toBe('Auto rojo 0 nuevo false ');
    expect(buildSearchText({})).toBe('');
    expect(buildSearchText(undefined)).toBe('');
  });
});
