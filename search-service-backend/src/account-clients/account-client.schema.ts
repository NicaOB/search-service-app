import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class AccountClient {
  @Prop({ type: String, required: true, immutable: true })
  ownerId: string;

  @Prop({ type: String, required: true })
  fullName: string;

  @Prop({ type: String, required: true })
  phone: string;

  @Prop({ type: String, required: true })
  email: string;
}

export const AccountClientSchema = SchemaFactory.createForClass(AccountClient);
AccountClientSchema.index({ ownerId: 1, email: 1 }, { unique: true });
