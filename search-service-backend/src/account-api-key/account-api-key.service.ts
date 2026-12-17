import { ConflictException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { AccountApiKey } from './account-api-key.schema.js';
import { nextKeyRotation, type RotationFrequency } from './rotation-frequency.js';

const PRIVATE_FIELDS = '+keyHash +encryptedKey +iv +authTag +rotationVersion';

@Injectable()
export class AccountApiKeyService {
  private readonly logger = new Logger(AccountApiKeyService.name);
  constructor(
    @InjectModel(AccountApiKey.name) private readonly keys: Model<AccountApiKey>,
    private readonly config: ConfigService,
  ) {}

  private encryptionKey(): Buffer {
    const key = this.config.get<string>('API_KEY_ENCRYPTION_KEY');
    if (!key || !/^[a-f0-9]{64}$/i.test(key)) {
      throw new ServiceUnavailableException('La API Key no está disponible: falta configurar API_KEY_ENCRYPTION_KEY con 64 caracteres hexadecimales.');
    }
    return Buffer.from(key, 'hex');
  }

  private reveal(record: AccountApiKey): string {
    const secret = this.encryptionKey();
    try {
      const decipher = createDecipheriv('aes-256-gcm', secret, Buffer.from(record.iv, 'hex'));
      decipher.setAAD(Buffer.from(record.ownerId));
      decipher.setAuthTag(Buffer.from(record.authTag, 'hex'));
      return Buffer.concat([decipher.update(Buffer.from(record.encryptedKey, 'hex')), decipher.final()]).toString('utf8');
    } catch {
      throw new ServiceUnavailableException('No se pudo recuperar la API Key de la cuenta. Revisá la configuración de cifrado.');
    }
  }

  async get(ownerId: string): Promise<{ apiKey: string | null }> {
    const record = await this.keys.findOne({ ownerId }).select(PRIVATE_FIELDS).exec();
    return { apiKey: record ? this.reveal(record) : null };
  }

  private generateEncryptedKey(ownerId: string) {
    const key = this.encryptionKey();
    const apiKey = `ss_${randomBytes(32).toString('hex')}`;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(ownerId));
    const encryptedKey = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]).toString('hex');
    return {
      keyHash: createHash('sha256').update(apiKey).digest('hex'),
      encryptedKey, iv: iv.toString('hex'), authTag: cipher.getAuthTag().toString('hex'),
    };
  }

  async rotate(ownerId: string, currentApiKey: string): Promise<{ apiKey: string }> {
    const keyHash = createHash('sha256').update(currentApiKey).digest('hex');
    const current = await this.keys.findOne({ ownerId, keyHash }).select(PRIVATE_FIELDS).exec();
    if (!current) throw new ConflictException('La API Key ya cambió o no está disponible. Actualizá la clave mostrada antes de volver a rotarla.');
    const replacement = this.generateEncryptedKey(ownerId);
    const now = new Date();
    const record = await this.keys.findOneAndUpdate({
      ownerId, keyHash, ...this.versionFilter(current),
    }, { $set: { ...replacement, lastRotatedAt: now, nextRotationAt: nextKeyRotation(current.rotationFrequency ?? 'MANUAL', now),
      rotationVersion: (current.rotationVersion ?? 0) + 1 } }, { returnDocument: 'after', runValidators: true }).select(PRIVATE_FIELDS).exec();
    if (!record) throw new ConflictException('La API Key ya cambió o no está disponible. Actualizá la clave mostrada antes de volver a rotarla.');
    return { apiKey: this.reveal(record) };
  }

  private versionFilter(record: AccountApiKey) {
    const version = record.rotationVersion ?? 0;
    return { rotationVersion: version === 0 ? { $in: [0, null] } : version };
  }

  private settings(record: AccountApiKey | null) {
    return { rotationFrequency: record?.rotationFrequency ?? 'MANUAL',
      nextRotationAt: record?.nextRotationAt ?? null, lastRotatedAt: record?.lastRotatedAt ?? null };
  }

  async getRotationSettings(ownerId: string) {
    const record = await this.keys.findOne({ ownerId }).select('rotationFrequency nextRotationAt lastRotatedAt').exec();
    return this.settings(record);
  }

  async updateRotationSettings(ownerId: string, frequency: RotationFrequency) {
    if (frequency !== 'MANUAL') this.encryptionKey();
    let current = await this.keys.findOne({ ownerId }).select('rotationFrequency nextRotationAt lastRotatedAt +rotationVersion').exec();
    if (!current) {
      if (frequency === 'MANUAL') return this.settings(null);
      await this.getOrCreate(ownerId);
      current = await this.keys.findOne({ ownerId }).select('rotationFrequency nextRotationAt lastRotatedAt +rotationVersion').exec();
    }
    if (!current) throw new ServiceUnavailableException('No se pudo configurar la rotación.');
    if ((current.rotationFrequency ?? 'MANUAL') === frequency &&
        (frequency === 'MANUAL' ? !current.nextRotationAt : !!current.nextRotationAt)) return this.settings(current);
    const record = await this.keys.findOneAndUpdate({ ownerId, ...this.versionFilter(current) }, {
      $set: { rotationFrequency: frequency, nextRotationAt: nextKeyRotation(frequency, new Date()), rotationVersion: (current.rotationVersion ?? 0) + 1 },
    }, { returnDocument: 'after', runValidators: true }).exec();
    if (!record) throw new ConflictException('La configuración o la clave cambió. Actualizá la configuración y volvé a intentar.');
    return this.settings(record);
  }

  async rotateDueKeys(now = new Date()): Promise<number> {
    const due = await this.keys.find({ rotationFrequency: { $in: ['MONTHLY', 'YEARLY'] }, nextRotationAt: { $lte: now },
      ownerId: { $type: 'string', $regex: '\\S' } }).select('ownerId rotationFrequency nextRotationAt +keyHash +rotationVersion').exec();
    let rotated = 0;
    for (const current of due) {
      try {
        const frequency = current.rotationFrequency;
        if (frequency !== 'MONTHLY' && frequency !== 'YEARLY') continue;
        const replacement = this.generateEncryptedKey(current.ownerId);
        const record = await this.keys.findOneAndUpdate({ ownerId: current.ownerId, keyHash: current.keyHash,
          ...this.versionFilter(current), rotationFrequency: frequency, nextRotationAt: { $lte: now } }, {
          $set: { ...replacement, lastRotatedAt: now, nextRotationAt: nextKeyRotation(frequency, now), rotationVersion: (current.rotationVersion ?? 0) + 1 },
        }, { returnDocument: 'after', runValidators: true }).select('_id').exec();
        if (record) rotated++;
      } catch {
        // Never log API Keys or abort rotations for the other accounts.
        this.logger.error('No se pudo completar una rotación automática de API Key. Se reintentará en la próxima revisión.');
      }
    }
    return rotated;
  }

  async getOrCreate(ownerId: string): Promise<{ apiKey: string }> {
    const existing = await this.get(ownerId);
    if (existing.apiKey) return { apiKey: existing.apiKey };
    await this.keys.init();
    const encrypted = this.generateEncryptedKey(ownerId);
    try {
      // One active key per account, including concurrent first visits.
      const record = await this.keys.findOneAndUpdate({ ownerId }, {
        $setOnInsert: { ownerId, ...encrypted, rotationFrequency: 'MANUAL', nextRotationAt: null, lastRotatedAt: null, rotationVersion: 0 },
      }, { upsert: true, returnDocument: 'after', runValidators: true }).select(PRIVATE_FIELDS).exec();
      if (!record) throw new ServiceUnavailableException('No se pudo generar la API Key.');
      return { apiKey: this.reveal(record) };
    } catch (error) {
      // Unique owner index also protects concurrent upserts on the first request.
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        const winner = await this.get(ownerId);
        if (winner.apiKey) return { apiKey: winner.apiKey };
      }
      throw error;
    }
  }

  async validate(apiKey: string | undefined): Promise<string> {
    if (!apiKey || !/^ss_[a-f0-9]{64}$/.test(apiKey)) {
      throw new UnauthorizedException('API Key inválida o ausente.');
    }
    const keyHash = createHash('sha256').update(apiKey).digest('hex');
    const record = await this.keys.findOne({ keyHash }).select('ownerId').exec();
    if (!record) throw new UnauthorizedException('API Key inválida o ausente.');
    return record.ownerId;
  }
}
