import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateGoalDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(240)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateGoalDto {
  @IsOptional()
  @IsString()
  @MaxLength(240)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

export class AddTeamMemberDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(120)
  name: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(120)
  role: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

export class AddExpenseDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  category: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  amount: number;

  @IsNotEmpty()
  @IsString()
  date: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class RecordDonationDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(120)
  donorName: string;

  @IsOptional()
  @IsEmail()
  donorEmail?: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsIn(['paystack', 'bank_transfer', 'cash', 'other'])
  paymentMethod?: 'paystack' | 'bank_transfer' | 'cash' | 'other';

  @IsOptional()
  @IsString()
  paystackReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;
}

export class PublicDonationDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(120)
  donorName: string;

  @IsNotEmpty()
  @IsEmail()
  donorEmail: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(100)
  amount: number;

  @IsOptional()
  @IsIn(['paystack', 'bank_transfer'])
  paymentMethod?: 'paystack' | 'bank_transfer';

  @IsOptional()
  @IsString()
  paystackReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;
}

export class UpdateDonationStatusDto {
  @IsNotEmpty()
  @IsIn(['approved', 'pending', 'rejected'])
  paymentStatus: 'approved' | 'pending' | 'rejected';
}
