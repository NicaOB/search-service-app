import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SnapshotDocument = Snapshot & Document;

export enum SnapshotStatus {
    RUN = 'RUN',
    RUNNING = 'RUNNING',
    STOP = 'STOP',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
}

@Schema({ timestamps: true })
export class Snapshot {
    @Prop({ type: [{ url: { type: String, required: true }, message: { type: String, required: true }, _id: false }], default: [] })
    pageErrors?: { url: string; message: string }[];

    @Prop({ type: Types.ObjectId, ref: 'Site', required: true, index: true })
    siteId: Types.ObjectId; // Referencia al sitio rastreado

    @Prop({required : true})
    title: string; // snapshot-YYYYMMDD-HHMMSS

    @Prop({ type: String, required: true, enum: SnapshotStatus, default: SnapshotStatus.RUN })
    status: SnapshotStatus;

    @Prop({ default: 0 })
    pagesVisited: number; // Total de páginas/URLs descargadas

    @Prop({ default: 0 })
    documentsExtracted: number; // Total de documentos extraídos

    @Prop({ type: Date })
    startedAt: Date;

    @Prop({ type: Date })
    finishedAt?: Date;

    @Prop({ required: false })
    errorMessage?: string;

}

export const SnapshotSchema = SchemaFactory.createForClass(Snapshot);
SnapshotSchema.index({ siteId: 1, status: 1, finishedAt: -1 });
