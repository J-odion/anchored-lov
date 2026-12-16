import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AppSettingsDocument = AppSettings & Document;

@Schema({ timestamps: true })
export class AppSettings {
  @Prop({ required: true, unique: true, default: 'global' })
  key: string;

  @Prop({ trim: true })
  paystackPublicKey?: string;

  @Prop()
  paystackSecretKeyEncrypted?: string;

  @Prop({ min: 100 })
  usdToNgnRate?: number;
}

export const AppSettingsSchema = SchemaFactory.createForClass(AppSettings);
