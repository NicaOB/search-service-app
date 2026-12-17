import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SiteDocument = Site & Document;

@Schema({ timestamps: true })
export class Site {
  @Prop({ type: String, enum: ['FAILED', 'COMPLETED'], default: 'FAILED' })
  linkedPageFailurePolicy?: 'FAILED' | 'COMPLETED';

  @Prop({ type: String, required: true, index: true, immutable: true })
  ownerId: string;

  @Prop({ type: Date, default: null })
  lastExecution: Date | null;

  @Prop({ type: Date })
  nextExecution?: Date;

  @Prop({ type: Boolean, default: false })
  isRunning: boolean;

  @Prop({ type: Boolean, default: true })
  isEnabled: boolean;

  @Prop({ type: Boolean, default: false })
  isArchived: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt: Date | null;

	@Prop({ required: true })
	name: string; // Nombre del sitio

	@Prop({ required: true })
	rootUrl: string; // URL raíz a visitar

	@Prop({ required: true, default: 1 })
	maxDepth: number; // Niveles de profundidad a inspeccionar

	@Prop({ required: true })
	frequency: string; // Intervalo entre ejecuciones en HH:MM (ej.: 02:30 o 25:00)

	@Prop({ required: true })
	documentExtractor: string; // Código JS con la función extract

	@Prop({ required: false })
	pageResolver?: string; // Código JS opcional para resolver enlaces
}

export const SiteSchema = SchemaFactory.createForClass(Site);
SiteSchema.index({ isDeleted: 1, isArchived: 1, isEnabled: 1, isRunning: 1, nextExecution: 1 });
