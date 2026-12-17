import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { calculateNextExecution } from '../common/frequency.js';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Site, SiteDocument } from '../schemas/site.schema.js';
import { CreateSiteDto } from './dto/create-site.dto.js';
import { UpdateSiteDto } from './dto/update-site.dto.js';

@Injectable()
export class SitesService {
  constructor(
    @InjectModel(Site.name) private readonly siteModel: Model<SiteDocument>,
  ) {}

  async create(createSiteDto: CreateSiteDto, ownerId: string): Promise<Site> {
    const nextExecution = calculateNextExecution(createSiteDto.frequency, new Date());
    const newSite = new this.siteModel({
      name: createSiteDto.name,
      rootUrl: createSiteDto.rootUrl,
      maxDepth: createSiteDto.maxDepth,
      frequency: createSiteDto.frequency,
      documentExtractor: createSiteDto.documentExtractor,
      pageResolver: createSiteDto.pageResolver,
      linkedPageFailurePolicy: createSiteDto.linkedPageFailurePolicy ?? 'FAILED',
      ownerId,
      lastExecution: null,
      nextExecution,
      isRunning: false,
      isEnabled: true,
      isArchived: false,
      isDeleted: false,
      deletedAt: null,
    });
    return newSite.save();
  }

  async findAll(ownerId: string): Promise<Site[]> {
    return this.siteModel.find({ ownerId, isDeleted: { $ne: true }, isArchived: { $ne: true } }).exec();
  }

  async findArchived(ownerId: string): Promise<Site[]> {
    return this.siteModel.find({ ownerId, isDeleted: { $ne: true }, isArchived: true }).exec();
  }

  async archive(id: string, ownerId: string): Promise<Site> {
    const site = await this.siteModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true } },
      { $set: { isArchived: true, isEnabled: false } },
      { new: true, runValidators: true },
    ).exec();
    if (!site) throw new NotFoundException(`Sitio con ID ${id} no encontrado`);
    return site;
  }

  async unarchive(id: string, ownerId: string): Promise<Site> {
    const site = await this.siteModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true }, isArchived: true },
      { $set: { isArchived: false, isEnabled: false } },
      { new: true, runValidators: true },
    ).exec();
    // A retried request must not stop a site that was already restored and activated.
    return site ?? this.findOne(id, ownerId);
  }

  async findNotificationSites(ownerId: string): Promise<SiteDocument[]> {
    return this.siteModel.find({ ownerId, isDeleted: { $ne: true } }).select('_id name').exec();
  }

  async findSearchSiteIds(ownerId: string): Promise<string[]> {
    const sites = await this.siteModel.find({ ownerId, isDeleted: { $ne: true } }).select('_id').exec();
    return sites.map(site => String(site._id));
  }

  async findDueForExecution(now: Date): Promise<SiteDocument[]> {
    return this.siteModel.find({
      isDeleted: { $ne: true },
      isArchived: { $ne: true },
      isEnabled: { $ne: false },
      isRunning: false,
      nextExecution: { $lte: now },
      ownerId: { $type: 'string', $regex: '\\S' },
    }).select('_id ownerId').exec();
  }

  async findOne(id: string, ownerId: string): Promise<Site> {
    const site = await this.siteModel.findOne({ _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true } }).exec();
    if (!site) {
      throw new NotFoundException(`Sitio con ID ${id} no encontrado`);
    }
    return site;
  }

  async reserveExecution(id: string, ownerId: string, onlyIfDue = false) {
    const current = await this.findOne(id, ownerId);
    const startedAt = new Date();
    const nextExecution = calculateNextExecution(current.frequency, startedAt);
    // Recheck availability and frequency in the write, not only in the initial read.
    const site = await this.siteModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id), ownerId,
        isDeleted: { $ne: true },
        isArchived: { $ne: true },
        isEnabled: { $ne: false },
        isRunning: { $ne: true }, frequency: current.frequency,
        ...(onlyIfDue ? { nextExecution: { $lte: startedAt } } : {}),
      },
      { $set: { isRunning: true, lastExecution: startedAt, nextExecution } },
      { new: true, runValidators: true },
    ).exec();
    return site ? { site, startedAt } : null;
  }

  async releaseExecution(id: string, ownerId: string, startedAt: Date): Promise<void> {
    // Release only this execution; never clear a newer reservation.
    await this.siteModel.updateOne(
      { _id: new Types.ObjectId(id), ownerId, isRunning: true, lastExecution: startedAt },
      { $set: { isRunning: false } },
    ).exec();
  }

  async remove(id: string, ownerId: string, confirmationName: string): Promise<{ deleted: boolean }> {
    const result = await this.siteModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true }, isArchived: true, name: confirmationName },
      { $set: { isDeleted: true, deletedAt: new Date(), isArchived: true, isEnabled: false } },
      { new: true, runValidators: true },
    ).exec();
    if (!result) {
      const site = await this.findOne(id, ownerId);
      if (!site.isArchived) throw new ConflictException('Solo se pueden eliminar sitios archivados.');
      throw new BadRequestException('El nombre de confirmación no coincide con el nombre actual del sitio.');
    }
    return { deleted: true };
  }

  async update(id: string, updateSiteDto: UpdateSiteDto, ownerId: string): Promise<Site> {
    const filter: { _id: Types.ObjectId; ownerId: string; frequency?: string; isArchived?: { $ne: boolean }; isDeleted: { $ne: boolean } } = {
      _id: new Types.ObjectId(id), ownerId, isDeleted: { $ne: true },
    };
    const changes: UpdateSiteDto & { nextExecution?: Date } = Object.assign({}, updateSiteDto);
    // Atomic guard: even a concurrent archive must prevent a Play update.
    if (updateSiteDto.isEnabled === true) filter.isArchived = { $ne: true };
    if (updateSiteDto.frequency !== undefined) {
      const nextExecution = calculateNextExecution(updateSiteDto.frequency, new Date());
      const current = await this.findOne(id, ownerId);
      filter.frequency = current.frequency;
      if (updateSiteDto.frequency !== current.frequency) changes.nextExecution = nextExecution;
    }
    const updatedSite = await this.siteModel
      .findOneAndUpdate(
        filter,
        { $set: changes },
        { new: true, runValidators: true },
      )
      .exec();

    if (!updatedSite) {
      if (updateSiteDto.isEnabled === true) {
        const current = await this.findOne(id, ownerId);
        if (current.isArchived) throw new ConflictException('Un sitio archivado no puede pasar a Play.');
      }
      if (filter.frequency !== undefined) {
        await this.findOne(id, ownerId);
        throw new ConflictException('La frecuencia cambió durante la edición. Volvé a intentar.');
      }
      throw new NotFoundException(`Sitio con ID ${id} no encontrado`);
    }

    return updatedSite;
  }
}
