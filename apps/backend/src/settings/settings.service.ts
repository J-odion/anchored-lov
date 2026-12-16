import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import axios from 'axios';
import {
  AppSettings,
  AppSettingsDocument,
} from './schemas/app-settings.schema.js';
import { UpdatePaymentSettingsDto } from './dto/update-payment-settings.dto.js';
import { DEFAULT_EXCHANGE_RATE } from '../crm/pricing.js';

export const DEFAULT_BANK_DETAILS = {
  accountNumber: '1029116942',
  bankName: 'GTB',
  accountName: 'Folashade Elizabeth Bamitale-Laizer',
};

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    @InjectModel(AppSettings.name)
    private readonly settingsModel: Model<AppSettingsDocument>,
    private readonly configService: ConfigService,
  ) {}

  private getEncryptionKey(): Buffer {
    const rawSecret =
      this.configService.get<string>('SETTINGS_ENCRYPTION_KEY') ||
      this.configService.get<string>('ADMIN_TOKEN_SECRET') ||
      this.configService.get<string>('ADMIN_API_KEY');
    if (!rawSecret) {
      throw new InternalServerErrorException(
        'Encryption secret is not configured on the server.',
      );
    }
    return createHash('sha256').update(rawSecret).digest();
  }

  encryptSecret(plaintext: string): string {
    const key = this.getEncryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
  }

  decryptSecret(ciphertext: string): string | null {
    try {
      const parts = ciphertext.split('.');
      if (parts.length !== 3) return null;
      const [ivB64, tagB64, dataB64] = parts;
      const key = this.getEncryptionKey();
      const decipher = createDecipheriv(
        'aes-256-gcm',
        key,
        Buffer.from(ivB64, 'base64url'),
      );
      decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataB64, 'base64url')),
        decipher.final(),
      ]);
      return decrypted.toString('utf8');
    } catch (err) {
      this.logger.error('Failed to decrypt stored Paystack secret key', err);
      return null;
    }
  }

  maskSecret(secret: string | null): string | null {
    if (!secret) return null;
    if (secret.length <= 12) return '••••••••';
    return `${secret.slice(0, 8)}••••${secret.slice(-4)}`;
  }

  private detectMode(
    publicKey?: string | null,
    secretKey?: string | null,
  ): 'live' | 'test' | 'unconfigured' {
    const key = secretKey || publicKey || '';
    if (key.startsWith('sk_live_') || key.startsWith('pk_live_')) return 'live';
    if (key.startsWith('sk_test_') || key.startsWith('pk_test_')) return 'test';
    return 'unconfigured';
  }

  private async getDoc(): Promise<AppSettingsDocument | null> {
    return this.settingsModel.findOne({ key: 'global' }).exec();
  }

  async getPaystackPublicKey(): Promise<string> {
    const doc = await this.getDoc();
    return (
      doc?.paystackPublicKey?.trim() ||
      this.configService.get<string>('PAYSTACK_PUBLIC_KEY')?.trim() ||
      ''
    );
  }

  async getPaystackSecretKey(): Promise<string | null> {
    const doc = await this.getDoc();
    if (doc?.paystackSecretKeyEncrypted) {
      const decrypted = this.decryptSecret(doc.paystackSecretKeyEncrypted);
      if (decrypted) return decrypted;
    }
    return (
      this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim() || null
    );
  }

  async getUsdToNgnRate(): Promise<number> {
    const doc = await this.getDoc();
    if (doc?.usdToNgnRate && doc.usdToNgnRate >= 100) {
      return doc.usdToNgnRate;
    }
    const envRate = Number(this.configService.get<string>('USD_TO_NGN_RATE'));
    return envRate >= 100 ? envRate : DEFAULT_EXCHANGE_RATE;
  }

  async getPaymentMode(): Promise<'bank_transfer' | 'paystack'> {
    const doc = await this.getDoc();
    return doc?.paymentMode || 'bank_transfer';
  }

  async getBankDetails() {
    const doc = await this.getDoc();
    return {
      accountNumber:
        doc?.bankAccountNumber?.trim() || DEFAULT_BANK_DETAILS.accountNumber,
      bankName: doc?.bankName?.trim() || DEFAULT_BANK_DETAILS.bankName,
      accountName:
        doc?.bankAccountName?.trim() || DEFAULT_BANK_DETAILS.accountName,
    };
  }

  async getPublicSettings() {
    const [paystackPublicKey, usdToNgnRate, paymentMode, bankDetails] =
      await Promise.all([
        this.getPaystackPublicKey(),
        this.getUsdToNgnRate(),
        this.getPaymentMode(),
        this.getBankDetails(),
      ]);
    return {
      paymentMode,
      bankDetails,
      paystackPublicKey,
      usdToNgnRate,
      paystackConfigured: Boolean(paystackPublicKey),
      paystackMode: this.detectMode(paystackPublicKey, null),
    };
  }

  async getAdminSettings() {
    const doc = await this.getDoc();
    const envPublic =
      this.configService.get<string>('PAYSTACK_PUBLIC_KEY')?.trim() || '';
    const envSecret =
      this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim() || null;

    const dbPublic = doc?.paystackPublicKey?.trim() || '';
    const dbSecret = doc?.paystackSecretKeyEncrypted
      ? this.decryptSecret(doc.paystackSecretKeyEncrypted)
      : null;

    const activePublic = dbPublic || envPublic;
    const activeSecret = dbSecret || envSecret;
    const source =
      dbPublic || dbSecret
        ? 'database'
        : envPublic || envSecret
          ? 'env'
          : 'none';

    return {
      paymentMode: doc?.paymentMode || 'bank_transfer',
      bankDetails: await this.getBankDetails(),
      paystackPublicKey: activePublic,
      paystackSecretKeyConfigured: Boolean(activeSecret),
      paystackSecretKeyMasked: this.maskSecret(activeSecret),
      paystackMode: this.detectMode(activePublic, activeSecret),
      source,
      usdToNgnRate: await this.getUsdToNgnRate(),
      updatedAt: (doc as any)?.updatedAt ?? null,
    };
  }

  async updatePaymentSettings(dto: UpdatePaymentSettingsDto) {
    if (dto.clearPaystackOverrides) {
      await this.settingsModel
        .findOneAndUpdate(
          { key: 'global' },
          {
            $unset: {
              paystackPublicKey: '',
              paystackSecretKeyEncrypted: '',
            },
            ...(dto.usdToNgnRate !== undefined
              ? { $set: { usdToNgnRate: dto.usdToNgnRate } }
              : {}),
          },
          { upsert: true, new: true },
        )
        .exec();
      return this.getAdminSettings();
    }

    const updates: Record<string, any> = {};
    if (dto.paymentMode !== undefined) {
      updates.paymentMode = dto.paymentMode;
    }
    if (dto.bankAccountNumber !== undefined && dto.bankAccountNumber.trim()) {
      updates.bankAccountNumber = dto.bankAccountNumber.trim();
    }
    if (dto.bankName !== undefined && dto.bankName.trim()) {
      updates.bankName = dto.bankName.trim();
    }
    if (dto.bankAccountName !== undefined && dto.bankAccountName.trim()) {
      updates.bankAccountName = dto.bankAccountName.trim();
    }
    if (dto.paystackPublicKey !== undefined && dto.paystackPublicKey.trim()) {
      updates.paystackPublicKey = dto.paystackPublicKey.trim();
    }
    if (dto.paystackSecretKey !== undefined && dto.paystackSecretKey.trim()) {
      updates.paystackSecretKeyEncrypted = this.encryptSecret(
        dto.paystackSecretKey.trim(),
      );
    }
    if (dto.usdToNgnRate !== undefined) {
      updates.usdToNgnRate = dto.usdToNgnRate;
    }

    await this.settingsModel
      .findOneAndUpdate(
        { key: 'global' },
        { $set: { key: 'global', ...updates } },
        { upsert: true, new: true },
      )
      .exec();

    return this.getAdminSettings();
  }

  async testPaystackConnection() {
    const secretKey = await this.getPaystackSecretKey();
    if (!secretKey) {
      throw new BadRequestException(
        'No Paystack secret key is configured yet. Add one and save before testing.',
      );
    }

    try {
      const response = await axios.get(
        'https://api.paystack.co/bank?perPage=1',
        {
          headers: { Authorization: `Bearer ${secretKey}` },
          timeout: 8000,
        },
      );
      if (response.data?.status === true) {
        return {
          ok: true,
          mode: this.detectMode(null, secretKey),
          message: 'Paystack secret key verified successfully.',
        };
      }
      throw new BadRequestException('Paystack returned an unexpected response.');
    } catch (error: any) {
      if (error instanceof BadRequestException) throw error;
      const status = error?.response?.status;
      if (status === 401) {
        throw new BadRequestException(
          'Paystack rejected this secret key (401 Unauthorized).',
        );
      }
      throw new BadRequestException(
        'Could not reach Paystack API. Please check your key and network connection.',
      );
    }
  }
}
