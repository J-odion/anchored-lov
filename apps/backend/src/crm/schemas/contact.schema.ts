import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContactDocument = Contact & Document;

export type PipelineStage =
  | 'new_inquiry'
  | 'consultation_booked'
  | 'active_client'
  | 'completed'
  | 'archived';

export type SessionStatus =
  | 'scheduled'
  | 'completed'
  | 'no_show'
  | 'rescheduled'
  | 'canceled';

export type ActivityType =
  | 'note'
  | 'call'
  | 'whatsapp'
  | 'email'
  | 'meeting'
  | 'status_change'
  | 'booking'
  | 'form';

@Schema({ _id: false })
export class Inquiry {
  @Prop()
  service: string;

  @Prop()
  message: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}
export const InquirySchema = SchemaFactory.createForClass(Inquiry);

@Schema({ _id: false })
export class Booking {
  @Prop()
  service: string;

  @Prop()
  sessionType: string;

  @Prop()
  preferredDate: string;

  @Prop()
  preferredTime: string;

  @Prop()
  needs: string;

  @Prop()
  paystackReference: string;

  @Prop({
    type: String,
    enum: ['paystack', 'bank_transfer'],
    default: 'paystack',
  })
  paymentMethod: 'paystack' | 'bank_transfer';

  @Prop({
    type: String,
    enum: ['pending', 'approved', 'rejected', 'no_payment', 'refunded'],
    default: 'approved',
  })
  paymentStatus: 'pending' | 'approved' | 'rejected' | 'no_payment' | 'refunded';

  @Prop()
  refundedAt?: Date;

  @Prop()
  refundAmount?: number;

  @Prop()
  refundReason?: string;

  @Prop({
    type: String,
    enum: ['scheduled', 'completed', 'no_show', 'rescheduled', 'canceled'],
    default: 'scheduled',
  })
  sessionStatus: SessionStatus;

  @Prop()
  meetingLink?: string;

  @Prop()
  reminderSentAt?: Date;

  @Prop()
  transferNote?: string;

  @Prop()
  paymentApprovedAt?: Date;

  @Prop()
  amountPaid: number;

  @Prop({ default: Date.now })
  createdAt: Date;
}
export const BookingSchema = SchemaFactory.createForClass(Booking);

@Schema({ _id: false })
export class EmailLog {
  @Prop({ required: true })
  subject: string;

  @Prop({ required: true })
  message: string;

  @Prop()
  resendId?: string;

  @Prop({ default: Date.now })
  sentAt: Date;
}
export const EmailLogSchema = SchemaFactory.createForClass(EmailLog);

@Schema({ _id: false })
export class ClinicalNote {
  @Prop({ required: true })
  content: string;

  @Prop({ default: 'Admin' })
  author: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}
export const ClinicalNoteSchema = SchemaFactory.createForClass(ClinicalNote);

@Schema({ _id: false })
export class ActivityEntry {
  @Prop({
    type: String,
    enum: [
      'note',
      'call',
      'whatsapp',
      'email',
      'meeting',
      'status_change',
      'booking',
      'form',
    ],
    default: 'note',
  })
  type: ActivityType;

  @Prop({ required: true })
  subject: string;

  @Prop()
  description?: string;

  @Prop({ default: 'Admin' })
  author: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}
export const ActivityEntrySchema = SchemaFactory.createForClass(ActivityEntry);

@Schema({ timestamps: true })
export class Contact {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop()
  name: string;

  @Prop()
  phone: string;

  @Prop()
  location: string;

  @Prop({ default: false })
  isSubscriber: boolean;

  @Prop({ default: 'lead' })
  status: string; // 'lead', 'client'

  @Prop({
    type: String,
    enum: [
      'new_inquiry',
      'consultation_booked',
      'active_client',
      'completed',
      'archived',
    ],
    default: 'new_inquiry',
  })
  pipelineStage: PipelineStage;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [InquirySchema], default: [] })
  inquiries: Inquiry[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings: Booking[];

  @Prop({ type: [EmailLogSchema], default: [] })
  emailLogs: EmailLog[];

  @Prop({ type: [ClinicalNoteSchema], default: [] })
  clinicalNotes: ClinicalNote[];

  @Prop({ type: [ActivityEntrySchema], default: [] })
  activities: ActivityEntry[];
}

export const ContactSchema = SchemaFactory.createForClass(Contact);
