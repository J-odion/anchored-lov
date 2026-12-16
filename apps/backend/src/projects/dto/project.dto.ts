import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProjectDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(160)
  name: string;

  @IsNotEmpty()
  @IsString()
  proposedDate: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budgetAmount?: number;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  proposedDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budgetAmount?: number;
}

export class UpdateProjectStatusDto {
  @IsNotEmpty()
  @IsIn(['draft', 'published', 'completed', 'postponed', 'canceled'])
  status: 'draft' | 'published' | 'completed' | 'postponed' | 'canceled';

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  completionReview?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  statusReason?: string;

  @IsOptional()
  @IsString()
  postponedToDate?: string;
}
