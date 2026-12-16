import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class UpdateBookingPaymentStatusDto {
  @IsNotEmpty()
  @IsString()
  reference: string;

  @IsNotEmpty()
  @IsIn(['approved', 'pending', 'rejected'])
  paymentStatus: 'approved' | 'pending' | 'rejected';
}
