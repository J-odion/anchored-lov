import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type EmailCampaignDocument = EmailCampaign & Document;

@Schema({ timestamps: true })
export class EmailCampaign {
  @Prop({ required: true })
  subject: string;

  @Prop({ required: true })
  message: string;

  @Prop({
    type: String,
    enum: ['all', 'subscribers', 'clients', 'leads', 'tag'],
    default: 'subscribers',
  })
  audienceType: 'all' | 'subscribers' | 'clients' | 'leads' | 'tag';

  @Prop()
  audienceTag?: string;

  @Prop({ default: 0 })
  recipientCount: number;

  @Prop({ default: 0 })
  sentCount: number;

  @Prop({ default: 0 })
  failedCount: number;

  @Prop({
    type: String,
    enum: ['sent', 'partial', 'failed'],
    default: 'sent',
  })
  status: 'sent' | 'partial' | 'failed';

  @Prop({ default: 'Admin' })
  createdBy: string;

  @Prop({ default: Date.now })
  sentAt: Date;
}

export const EmailCampaignSchema = SchemaFactory.createForClass(EmailCampaign);
