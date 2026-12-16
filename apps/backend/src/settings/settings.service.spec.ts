import { ConfigService } from '@nestjs/config';
import { describe, it, expect, vi } from 'vitest';
import { SettingsService } from './settings.service.js';

describe('SettingsService', () => {
  const createService = (
    env: Record<string, string | undefined> = {},
    storedDoc: any = null,
  ) => {
    const configService = {
      get: (key: string) =>
        env[key] ?? (key === 'ADMIN_API_KEY' ? 'test-encryption-secret' : undefined),
    } as unknown as ConfigService;

    const mockModel = {
      findOne: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(storedDoc),
      }),
      findOneAndUpdate: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(storedDoc),
      }),
    };

    const service = new SettingsService(mockModel as any, configService);
    return { service, mockModel };
  };

  it('encrypts and decrypts Paystack secret keys using AES-256-GCM', () => {
    const { service } = createService();
    const original = 'sk_live_1234567890abcdef';
    const encrypted = service.encryptSecret(original);

    expect(encrypted).not.toContain(original);
    expect(encrypted.split('.')).toHaveLength(3);
    expect(service.decryptSecret(encrypted)).toBe(original);
  });

  it('masks secret keys safely for admin display', () => {
    const { service } = createService();
    expect(service.maskSecret('sk_live_1234567890abcd')).toBe(
      'sk_live_••••abcd',
    );
    expect(service.maskSecret(null)).toBeNull();
  });

  it('prefers database overrides over env variables', async () => {
    const { service: helper } = createService();
    const encryptedDbSecret = helper.encryptSecret('sk_live_dboverride9999');

    const { service } = createService(
      {
        PAYSTACK_PUBLIC_KEY: 'pk_test_envkey',
        PAYSTACK_SECRET_KEY: 'sk_test_envsecret',
      },
      {
        key: 'global',
        paystackPublicKey: 'pk_live_dbpublic',
        paystackSecretKeyEncrypted: encryptedDbSecret,
        usdToNgnRate: 1650,
      },
    );

    expect(await service.getPaystackPublicKey()).toBe('pk_live_dbpublic');
    expect(await service.getPaystackSecretKey()).toBe('sk_live_dboverride9999');
    expect(await service.getUsdToNgnRate()).toBe(1650);

    const adminSettings = await service.getAdminSettings();
    expect(adminSettings.source).toBe('database');
    expect(adminSettings.paystackMode).toBe('live');
    expect(adminSettings.paystackSecretKeyMasked).toBe('sk_live_••••9999');
  });
});
