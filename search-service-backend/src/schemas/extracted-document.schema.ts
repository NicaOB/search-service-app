import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema as MongooseSchema } from 'mongoose';

export type ExtractedDocumentDocument = ExtractedDocument & Document;

@Schema({ timestamps: true })
export class ExtractedDocument {
    @Prop({ type: Types.ObjectId, ref: 'Site', required: true, index: true })
    siteId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Snapshot', required: true, index: true })
    snapshotId: Types.ObjectId; // Vincula el documento a una "foto" (FK) específica

    @Prop({ required: true })
    url: string; // URL individual de la página donde se extrajo

    @Prop({ type: MongooseSchema.Types.Mixed, required: true })
    data: Record<string, any>; // JSON flexible devuelto por extract
}

export const ExtractedDocumentSchema = SchemaFactory.createForClass(ExtractedDocument);
