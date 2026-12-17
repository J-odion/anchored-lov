import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateContactDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  location?: string;

  @IsOptional()
  @IsIn(['lead', 'client'])
  status?: 'lead' | 'client';

  @IsOptional()
  @IsBoolean()
  isSubscriber?: boolean;

  @IsOptional()
  @IsIn([
    'new_inquiry',
    'consultation_booked',
    'active_client',
    'completed',
    'archived',
  ])
  pipelineStage?:
    | 'new_inquiry'
    | 'consultation_booked'
    | 'active_client'
    | 'completed'
    | 'archived';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateBookingSessionDto {
  @IsString()
  @IsNotEmpty()
  reference: string;

  @IsOptional()
  @IsIn(['scheduled', 'completed', 'no_show', 'rescheduled', 'canceled'])
  sessionStatus?:
    | 'scheduled'
    | 'completed'
    | 'no_show'
    | 'rescheduled'
    | 'canceled';

  @IsOptional()
  @IsString()
  @MaxLength(60)
  preferredDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  preferredTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetingLink?: string;
}

export class AddActivityDto {
  @IsIn([
    'note',
    'call',
    'whatsapp',
    'email',
    'meeting',
    'status_change',
    'booking',
    'form',
  ])
  type:
    | 'note'
    | 'call'
    | 'whatsapp'
    | 'email'
    | 'meeting'
    | 'status_change'
    | 'booking'
    | 'form';

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;
}

export class ImportContactRowDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsIn(['lead', 'client'])
  status?: 'lead' | 'client';
}

export class ImportContactsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportContactRowDto)
  contacts: ImportContactRowDto[];

  @IsOptional()
  @IsString()
  @MaxLength(60)
  tag?: string;

  @IsOptional()
  @IsBoolean()
  markAsSubscriber?: boolean;
}

export class SendCampaignDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(15000)
  message: string;

  @IsIn(['all', 'subscribers', 'clients', 'leads', 'tag'])
  audienceType: 'all' | 'subscribers' | 'clients' | 'leads' | 'tag';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  audienceTag?: string;
}

export class FormFieldDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  label: string;

  @IsIn(['text', 'textarea', 'email', 'select', 'rating'])
  type: 'text' | 'textarea' | 'email' | 'select' | 'rating';

  @IsBoolean()
  required: boolean;

  @IsOptional()
  @IsString()
  placeholder?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}

export class UpsertFormDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  slug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldDto)
  fields: FormFieldDto[];
}

export class CreateBookingIntentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  location?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  service: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  sessionType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  preferredDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  preferredTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  needs?: string;
}

export class RefundBookingDto {
  @IsString()
  @IsNotEmpty()
  reference: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class SubmitFormDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  respondentName?: string;

  @IsOptional()
  @IsEmail()
  respondentEmail?: string;

  @IsObject()
  answers: Record<string, string>;
}
