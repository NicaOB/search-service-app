import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { RotationFrequency } from './rotation-frequency.js';

@Schema({ timestamps: true })
export class AccountApiKey {
  @Prop({ type: String, enum: ['MANUAL', 'MONTHLY', 'YEARLY'], default: 'MANUAL' })
  rotationFrequency?: RotationFrequency;

  @Prop({ type: Date, default: null })
  nextRotationAt?: Date | null;

  @Prop({ type: Date, default: null })
  lastRotatedAt?: Date | null;

  @Prop({ type: Number, default: 0, min: 0, select: false })
  rotationVersion?: number;

  @Prop({ type: String, required: true, unique: true, immutable: true })
  ownerId: string;

  @Prop({ type: String, required: true, unique: true, select: false })
  keyHash: string;

  @Prop({ type: String, required: true, select: false })
  encryptedKey: string;

  @Prop({ type: String, required: true, select: false })
  iv: string;

  @Prop({ type: String, required: true, select: false })
  authTag: string;
}

export const AccountApiKeySchema = SchemaFactory.createForClass(AccountApiKey);
AccountApiKeySchema.index({ rotationFrequency: 1, nextRotationAt: 1 });
