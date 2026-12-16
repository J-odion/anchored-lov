import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class UpdatePaymentSettingsDto {
  @IsOptional()
  @IsString()
  @Matches(/^(pk_(test|live)_[A-Za-z0-9]+)?$/, {
    message: 'Paystack public key must start with pk_test_ or pk_live_',
  })
  paystackPublicKey?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(sk_(test|live)_[A-Za-z0-9]+)?$/, {
    message: 'Paystack secret key must start with sk_test_ or sk_live_',
  })
  paystackSecretKey?: string;

  @IsOptional()
  @IsNumber()
  @Min(100)
  usdToNgnRate?: number;

  @IsOptional()
  @IsBoolean()
  clearPaystackOverrides?: boolean;
}
