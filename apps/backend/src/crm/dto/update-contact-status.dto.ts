import { IsIn, IsNotEmpty } from 'class-validator';

export class UpdateContactStatusDto {
  @IsNotEmpty()
  @IsIn(['lead', 'client'])
  status: 'lead' | 'client';
}
