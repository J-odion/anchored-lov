import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AppSettingsDocument = AppSettings & Document;

export type PaymentMode = 'bank_transfer' | 'paystack';

@Schema({ timestamps: true })
export class AppSettings {
  @Prop({ required: true, unique: true, default: 'global' })
  key: string;

  @Prop({
    type: String,
    enum: ['bank_transfer', 'paystack'],
    default: 'bank_transfer',
  })
  paymentMode: PaymentMode;

  @Prop({ trim: true, default: '1029116942' })
  bankAccountNumber: string;

  @Prop({ trim: true, default: 'GTB' })
  bankName: string;

  @Prop({ trim: true, default: 'Folashade Elizabeth Bamitale-Laizer' })
  bankAccountName: string;

  @Prop({ trim: true })
  paystackPublicKey?: string;

  @Prop()
  paystackSecretKeyEncrypted?: string;

  @Prop({ min: 100 })
  usdToNgnRate?: number;
}

export const AppSettingsSchema = SchemaFactory.createForClass(AppSettings);
