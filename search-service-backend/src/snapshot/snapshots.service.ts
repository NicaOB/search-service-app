import { Injectable, NotFoundException } from '@nestjs/common';
import { SitesService } from '../sites/sites.service.js';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Snapshot, SnapshotDocument, SnapshotStatus } from '../schemas/snapshot.schema.js';
import { ExtractedDocument, ExtractedDocumentDocument } from '../schemas/extracted-document.schema.js';

@Injectable()
export class SnapshotsService {
  constructor(
    @InjectModel(Snapshot.name)
    private readonly snapshotModel: Model<SnapshotDocument>,
    @InjectModel(ExtractedDocument.name)
    private readonly extractedDocumentModel: Model<ExtractedDocumentDocument>,
    private readonly sitesService: SitesService,
  ) {}

  async findFailureNotifications(ownerId: string) {
    const sites = await this.sitesService.findNotificationSites(ownerId);
    if (sites.length === 0) return [];
    const names = new Map(sites.map(site => [String(site._id), site.name]));
    const snapshots = await this.snapshotModel.find({
      siteId: { $in: sites.map(site => site._id) }, status: SnapshotStatus.FAILED,
    }).select('_id siteId finishedAt startedAt errorMessage').sort({ finishedAt: -1, _id: -1 }).exec();
    return snapshots.map(snapshot => ({
      id: String(snapshot._id), siteId: String(snapshot.siteId),
      siteName: names.get(String(snapshot.siteId)) ?? 'Sitio',
      failedAt: snapshot.finishedAt ?? snapshot.startedAt,
      message: snapshot.errorMessage || 'La corrida terminó con un fallo. Revisá el snapshot para más información.',
    }));
  }

  async findLatestSuccessful(siteId: string, ownerId: string): Promise<SnapshotDocument | null> {
    await this.sitesService.findOne(siteId, ownerId);
    return this.snapshotModel.findOne({ siteId: new Types.ObjectId(siteId), status: SnapshotStatus.COMPLETED })
      .sort({ startedAt: -1, _id: -1 }).exec();
  }

  async findDocumentsForIndexing(siteId: string, snapshotId: string): Promise<ExtractedDocumentDocument[]> {
    return this.extractedDocumentModel.find({
      siteId: new Types.ObjectId(siteId), snapshotId: new Types.ObjectId(snapshotId),
    }).exec();
  }

  async startExecution(siteId: string, startedAt: Date): Promise<SnapshotDocument> {
    return this.snapshotModel.create({
      siteId: new Types.ObjectId(siteId),
      title: `snapshot-${startedAt.toISOString()}`,
      status: SnapshotStatus.RUNNING,
      pagesVisited: 0,
      documentsExtracted: 0,
      startedAt,
    });
  }

  async saveDocument(snapshotId: string, siteId: string, url: string, data: Record<string, unknown>): Promise<void> {
    await this.extractedDocumentModel.create({
      snapshotId: new Types.ObjectId(snapshotId),
      siteId: new Types.ObjectId(siteId),
      url,
      data,
    });
  }

  async finishExecution(
    snapshotId: string,
    status: SnapshotStatus.COMPLETED | SnapshotStatus.FAILED,
    pagesVisited: number,
    documentsExtracted: number,
    errorMessage?: string,
    pageErrors?: { url: string; message: string }[],
  ): Promise<SnapshotDocument> {
    const snapshot = await this.snapshotModel.findOneAndUpdate(
      { _id: new Types.ObjectId(snapshotId), status: SnapshotStatus.RUNNING },
      { $set: { status, finishedAt: new Date(), pagesVisited, documentsExtracted,
        ...(errorMessage !== undefined ? { errorMessage } : {}),
        ...(pageErrors !== undefined ? { pageErrors } : {}) } },
      { new: true, runValidators: true },
    ).exec();
    if (!snapshot) throw new NotFoundException(`Snapshot en ejecución ${snapshotId} no encontrado`);
    return snapshot;
  }

  // Listar todas las corridas de un sitio específico ordenadas de más reciente a más antigua
  async findBySite(siteId: string, ownerId: string): Promise<Snapshot[]> {
    await this.sitesService.findOne(siteId, ownerId);
    return this.snapshotModel
      .find({ siteId: new Types.ObjectId(siteId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Obtener una corrida por su ID
  async findOne(id: string, ownerId: string): Promise<Snapshot> {
    const snapshot = await this.snapshotModel.findById(id).exec();
    if (!snapshot) {
      throw new NotFoundException(`Snapshot con ID ${id} no encontrado`);
    }
    await this.sitesService.findOne(snapshot.siteId.toString(), ownerId);
    return snapshot;
  }

  // Obtener los documentos extraídos pertenecientes a un snapshot con paginación
  async findDocumentsBySnapshot(
    snapshotId: string,
    ownerId: string,
    page: number = 1,
    limit: number = 25,
  ): Promise<{ total: number; page: number; limit: number; items: ExtractedDocument[] }> {
    const snapshot = await this.findOne(snapshotId, ownerId);
    const filter = { snapshotId: new Types.ObjectId(snapshotId), siteId: snapshot.siteId };

    const [total, items] = await Promise.all([
      this.extractedDocumentModel.countDocuments(filter).exec(),
      this.extractedDocumentModel
        .find(filter)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
    ]);

    return {
      total,
      page,
      limit,
      items,
    };
  }

  // Método de demostración manual
  async createMockRun(siteId: string, ownerId: string) {
    await this.sitesService.findOne(siteId, ownerId);
    const siteObjectId = new Types.ObjectId(siteId);

  // 1. Crear el Snapshot manual ligado al sitio
    const snapshot = await this.snapshotModel.create({
      siteId: siteObjectId,
      status: SnapshotStatus.COMPLETED,
      title: " snapshot-YYYYMMDD-HHMMSS",
      pagesVisited: 1,
      documentsExtracted: 1,
      startedAt: new Date(),
      finishedAt: new Date()
    });

    // 2. Crear el documento extraído ligado al snapshot recién creado
    const document = await this.extractedDocumentModel.create({
      siteId: siteObjectId,
      snapshotId: snapshot._id, // <--- Aquí queda formalmente ligado
      url: 'https://ejemplo-demo.com/producto/zapatillas-test',
      data: {
        title: 'Zapatillas de Demostración Pro',
        price: '$99.99',
        category: 'Calzado Deportivo',
        description: 'Documento insertado manualmente para pruebas de visor.',
      },
    });

    return {
      message: 'Snapshot y documento simulados creados con éxito',
      snapshot,
      document,
    };
  }
}
