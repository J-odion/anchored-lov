import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type IntakeFormDocument = IntakeForm & Document;
export type FormSubmissionDocument = FormSubmission & Document;

@Schema({ _id: false })
export class FormFieldDef {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  label: string;

  @Prop({
    type: String,
    enum: ['text', 'textarea', 'email', 'select', 'rating'],
    default: 'text',
  })
  type: 'text' | 'textarea' | 'email' | 'select' | 'rating';

  @Prop({ default: false })
  required: boolean;

  @Prop()
  placeholder?: string;

  @Prop({ type: [String], default: [] })
  options?: string[];
}
export const FormFieldDefSchema = SchemaFactory.createForClass(FormFieldDef);

@Schema({ timestamps: true })
export class IntakeForm {
  @Prop({ required: true, unique: true })
  slug: string;

  @Prop({ required: true })
  title: string;

  @Prop()
  description?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isSystem: boolean;

  @Prop({ type: [FormFieldDefSchema], default: [] })
  fields: FormFieldDef[];
}
export const IntakeFormSchema = SchemaFactory.createForClass(IntakeForm);

@Schema({ timestamps: true })
export class FormSubmission {
  @Prop({ required: true })
  formId: string;

  @Prop({ required: true })
  formSlug: string;

  @Prop({ required: true })
  formTitle: string;

  @Prop()
  respondentName?: string;

  @Prop()
  respondentEmail?: string;

  @Prop({ type: Object, default: {} })
  answers: Record<string, string>;
}
export const FormSubmissionSchema =
  SchemaFactory.createForClass(FormSubmission);
