import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  MaxLength,
} from 'class-validator';

export class CreateClientDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsNotEmpty()
  @IsString()
  service: string;

  @IsOptional()
  @IsString()
  sessionType?: string;

  @IsOptional()
  @IsString()
  preferredDate?: string;

  @IsOptional()
  @IsString()
  preferredTime?: string;

  @IsOptional()
  @IsString()
  needs?: string;

  @IsOptional()
  @IsIn(['paystack', 'bank_transfer'])
  paymentMethod?: 'paystack' | 'bank_transfer';

  @IsOptional()
  @IsString()
  paystackReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  transferNote?: string;

  @IsOptional()
  @IsNumber()
  amountPaid?: number;
}
