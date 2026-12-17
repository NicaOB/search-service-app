import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types, model } from 'mongoose';
import { vi } from 'vitest';
import { Site, SiteSchema } from '../schemas/site.schema.js';
import { SitesService } from './sites.service.js';

const id = new Types.ObjectId().toHexString();
const ownerId = 'auth0|alice';
const start = new Date('2026-11-22T14:00:00.000Z');
const input = { name: 'Noticias', rootUrl: 'https://example.com', frequency: '02:30', maxDepth: 1, documentExtractor: 'function extract() { return []; }' };
const query = (value: unknown) => ({ exec: () => Promise.resolve(value) });

describe('SitesService: calendario de ejecuciones', () => {
  let service: SitesService;
  const save = vi.fn();
  class SiteModel {
    constructor(private readonly values: unknown) {}
    save() { return save(this.values); }
    static findOne = vi.fn();
    static find = vi.fn();
    static findOneAndUpdate = vi.fn();
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ providers: [SitesService, { provide: getModelToken(Site.name), useValue: SiteModel }] }).compile();
    service = module.get(SitesService);
    await module.close();
  });
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(start);
    vi.resetAllMocks();
    save.mockImplementation(value => Promise.resolve(value));
    SiteModel.findOne.mockReturnValue(query({ ...input, ownerId }));
    SiteModel.findOneAndUpdate.mockReturnValue(query({ ...input, ownerId }));
  });
  afterEach(() => vi.useRealTimers());

  it('programa la primera ejecución desde la creación y no la marca como iniciada', async () => {
    const result = await service.create(input, ownerId);
    expect(result).toMatchObject({ ownerId, lastExecution: null, isRunning: false,
      nextExecution: new Date('2026-11-22T16:30:00Z') });
  });

  it('consulta solo sitios vencidos, libres y con propietario, proyectando ID y ownerId', async () => {
    const select = vi.fn().mockReturnValue(query([]));
    SiteModel.find.mockReturnValue({ select });
    await expect(service.findDueForExecution(start)).resolves.toEqual([]);
    expect(SiteModel.find).toHaveBeenCalledWith({
      isDeleted: { $ne: true },
      isArchived: { $ne: true },
      isRunning: false, isEnabled: { $ne: false }, nextExecution: { $lte: start }, ownerId: { $type: 'string', $regex: '\\S' },
    });
    expect(select).toHaveBeenCalledWith('_id ownerId');
  });

  it('la búsqueda obtiene solo IDs de la cuenta, incluyendo sitios en Stop', async () => {
    const select = vi.fn().mockReturnValue(query([{ _id: new Types.ObjectId(id), isEnabled: false }]));
    SiteModel.find.mockReturnValue({ select });
    await expect(service.findSearchSiteIds(ownerId)).resolves.toEqual([id]);
    expect(SiteModel.find).toHaveBeenCalledWith({ ownerId, isDeleted: { $ne: true } });
    expect(select).toHaveBeenCalledWith('_id');
  });

  it('archiva y detiene en una sola actualización, sin alterar calendario ni bloqueo', async () => {
    await service.archive(id, ownerId);
    expect(SiteModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true } },
      { $set: { isArchived: true, isEnabled: false } },
      { new: true, runValidators: true },
    );
  });

  it('desarchiva en Stop con un filtro atómico sin alterar otros campos', async () => {
    await service.unarchive(id, ownerId);
    expect(SiteModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true }, isArchived: true },
      { $set: { isArchived: false, isEnabled: false } },
      { new: true, runValidators: true },
    );
  });

  it('elimina lógicamente con nombre y archivado en el filtro atómico, sin tocar los demás campos', async () => {
    await expect(service.remove(id, ownerId, input.name)).resolves.toEqual({ deleted: true });
    expect(SiteModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true }, isArchived: true, name: input.name },
      { $set: { isDeleted: true, deletedAt: start, isArchived: true, isEnabled: false } },
      { new: true, runValidators: true },
    );
  });

  it('Play comprueba isArchived en el filtro atómico, incluso si se archiva durante la edición', async () => {
    SiteModel.findOneAndUpdate.mockReturnValue(query(null));
    SiteModel.findOne.mockReturnValue(query({ ...input, ownerId, isArchived: true }));
    await expect(service.update(id, { isEnabled: true }, ownerId)).rejects.toMatchObject({ status: 409 });
    expect(SiteModel.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ ownerId, isArchived: { $ne: true } });
  });

  it('separa listados activos y archivados sin excluir registros antiguos sin isArchived', async () => {
    SiteModel.find.mockReturnValue(query([]));
    await service.findAll(ownerId);
    expect(SiteModel.find).toHaveBeenLastCalledWith({ ownerId, isDeleted: { $ne: true }, isArchived: { $ne: true } });
    await service.findArchived(ownerId);
    expect(SiteModel.find).toHaveBeenLastCalledWith({ ownerId, isDeleted: { $ne: true }, isArchived: true });
  });

  it('guarda frecuencia y nueva fecha juntas, manteniendo el filtro del propietario', async () => {
    vi.setSystemTime(new Date('2026-11-22T15:00:00Z'));
    await service.update(id, { frequency: '48:00' }, ownerId);
    const [filter, update] = SiteModel.findOneAndUpdate.mock.calls[0];
    expect(filter).toEqual({ _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true }, frequency: '02:30' });
    expect(update).toEqual({ $set: { frequency: '48:00', nextExecution: new Date('2026-11-24T15:00:00Z') } });
  });

  it('no reprograma si se reenvía la misma frecuencia con otra edición', async () => {
    await service.update(id, { name: 'Editado', frequency: '02:30' }, ownerId);
    expect(SiteModel.findOneAndUpdate.mock.calls[0][1]).toEqual({ $set: { name: 'Editado', frequency: '02:30' } });
  });

  it('no toca el calendario cuando se omite frequency', async () => {
    await service.update(id, { name: 'Editado' }, ownerId);
    expect(SiteModel.findOne).not.toHaveBeenCalled();
    expect(SiteModel.findOneAndUpdate.mock.calls[0][1]).toEqual({ $set: { name: 'Editado' } });
  });

  it('no modifica lastExecution ni isRunning al cambiar frecuencia durante un trabajo', async () => {
    SiteModel.findOne.mockReturnValue(query({ ...input, ownerId, isRunning: true, lastExecution: start }));
    await service.update(id, { frequency: '00:05' }, ownerId);
    const values = SiteModel.findOneAndUpdate.mock.calls[0][1].$set;
    expect(values).not.toHaveProperty('isRunning');
    expect(values).not.toHaveProperty('lastExecution');
  });

  it('informa conflicto si cambia la frecuencia entre lectura y actualización', async () => {
    SiteModel.findOneAndUpdate.mockReturnValue(query(null));
    await expect(service.update(id, { frequency: '00:05' }, ownerId)).rejects.toMatchObject({ status: 409 });
  });

  it('mantiene el 404 si el sitio desaparece o no pertenece al usuario', async () => {
    SiteModel.findOne.mockReturnValue(query(null));
    await expect(service.update(id, { frequency: '00:05' }, ownerId)).rejects.toMatchObject({ status: 404 });
    expect(SiteModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rechaza duraciones que desbordan sin escribir en MongoDB', async () => {
    await expect(service.create({ ...input, frequency: '2400000000:00' }, ownerId)).rejects.toMatchObject({ status: 400 });
    await expect(service.update(id, { frequency: '99999999999999999999:00' }, ownerId)).rejects.toMatchObject({ status: 400 });
    expect(save).not.toHaveBeenCalled();
    expect(SiteModel.findOneAndUpdate).not.toHaveBeenCalled();
  });
});

describe('SiteSchema: campos de ejecución', () => {
  const SiteModel = model('SiteCalendarTest', SiteSchema);
  it('aplica defaults sin inventar una ejecución ni una fecha en registros anteriores', () => {
    const site = new SiteModel({ ...input, ownerId });
    expect(site.lastExecution).toBeNull();
    expect(site.isRunning).toBe(false);
    expect(site.isEnabled).toBe(true);
    expect(site.nextExecution).toBeUndefined();
  });
  it('define un índice para la futura consulta de sitios pendientes', () => {
    expect(SiteSchema.indexes().some(([fields]) => fields.isRunning === 1 && fields.nextExecution === 1)).toBe(true);
  });
});
