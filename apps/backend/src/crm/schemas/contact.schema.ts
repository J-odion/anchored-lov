import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContactDocument = Contact & Document;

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
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved',
  })
  paymentStatus: 'pending' | 'approved' | 'rejected';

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

  @Prop({ type: [InquirySchema], default: [] })
  inquiries: Inquiry[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings: Booking[];

  @Prop({ type: [EmailLogSchema], default: [] })
  emailLogs: EmailLog[];

  @Prop({ type: [ClinicalNoteSchema], default: [] })
  clinicalNotes: ClinicalNote[];
}

export const ContactSchema = SchemaFactory.createForClass(Contact);
