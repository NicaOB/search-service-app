import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { vi } from 'vitest';
import { SnapshotsService } from '../snapshot/snapshots.service.js';
import { SitesService } from '../sites/sites.service.js';
import { Snapshot, SnapshotStatus } from '../schemas/snapshot.schema.js';
import { ExtractedDocument } from '../schemas/extracted-document.schema.js';

describe('Fuente MongoDB de indexación', () => {
  let service: SnapshotsService;
  const sites = { findOne: vi.fn() };
  const snapshots = { findOne: vi.fn() };
  const documents = { find: vi.fn() };
  const siteId = new Types.ObjectId().toHexString();
  const snapshotId = new Types.ObjectId().toHexString();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ providers: [SnapshotsService,
      { provide: SitesService, useValue: sites },
      { provide: getModelToken(Snapshot.name), useValue: snapshots },
      { provide: getModelToken(ExtractedDocument.name), useValue: documents },
    ] }).compile();
    service = module.get(SnapshotsService);
  });
  beforeEach(() => { vi.resetAllMocks(); sites.findOne.mockResolvedValue({}); });

  it('selecciona solo COMPLETED, ordena por inicio e ID y valida primero el propietario', async () => {
    const sort = vi.fn().mockReturnValue({ exec: () => Promise.resolve({ _id: snapshotId }) });
    snapshots.findOne.mockReturnValue({ sort });
    await expect(service.findLatestSuccessful(siteId, 'auth0|alice')).resolves.toEqual({ _id: snapshotId });
    expect(sites.findOne).toHaveBeenCalledWith(siteId, 'auth0|alice');
    expect(snapshots.findOne).toHaveBeenCalledWith({ siteId: new Types.ObjectId(siteId), status: SnapshotStatus.COMPLETED });
    expect(sort).toHaveBeenCalledWith({ startedAt: -1, _id: -1 });
  });

  it('no consulta snapshots cuando el sitio no pertenece a la cuenta', async () => {
    sites.findOne.mockRejectedValue(new NotFoundException());
    await expect(service.findLatestSuccessful(siteId, 'auth0|bob')).rejects.toMatchObject({ status: 404 });
    expect(snapshots.findOne).not.toHaveBeenCalled();
  });

  it('recupera documentos filtrando simultáneamente por sitio y snapshot', async () => {
    documents.find.mockReturnValue({ exec: () => Promise.resolve([]) });
    await expect(service.findDocumentsForIndexing(siteId, snapshotId)).resolves.toEqual([]);
    expect(documents.find).toHaveBeenCalledWith({ siteId: new Types.ObjectId(siteId), snapshotId: new Types.ObjectId(snapshotId) });
  });
});
