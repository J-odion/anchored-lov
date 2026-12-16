import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import { AuthService, DEFAULT_ADMIN_EMAIL } from './auth.service.js';

describe('AuthService', () => {
  const createService = (overrides: Record<string, string | undefined> = {}) => {
    const configMap: Record<string, string | undefined> = {
      ADMIN_API_KEY: 'super-secret-signing-key',
      ...overrides,
    };
    const configService = {
      get: (key: string) => configMap[key],
    } as unknown as ConfigService;

    const mockModel = {
      countDocuments: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(0),
      }),
      create: vi.fn().mockResolvedValue({}),
      findOne: vi.fn(),
    };

    const service = new AuthService(mockModel as any, configService);
    return { service, mockModel };
  };

  it('seeds a default admin user when none exists', async () => {
    const { service, mockModel } = createService();
    await service.ensureDefaultAdmin();

    expect(mockModel.create).toHaveBeenCalledOnce();
    const createdArg = mockModel.create.mock.calls[0][0];
    expect(createdArg.email).toBe(DEFAULT_ADMIN_EMAIL);
    expect(createdArg.role).toBe('admin');
    expect(createdArg.passwordHash).toContain(':');
  });

  it('skips seeding when an admin user already exists', async () => {
    const { service, mockModel } = createService();
    mockModel.countDocuments.mockReturnValue({
      exec: vi.fn().mockResolvedValue(1),
    });

    await service.ensureDefaultAdmin();
    expect(mockModel.create).not.toHaveBeenCalled();
  });

  it('authenticates with valid email/password and verifies signed token', async () => {
    const { service, mockModel } = createService();
    const hash = service.hashPassword('MySecurePass123!');
    const mockUser = {
      _id: '507f1f77bcf86cd799439011',
      email: DEFAULT_ADMIN_EMAIL,
      name: 'Anchored Love Admin',
      role: 'admin',
      passwordHash: hash,
      save: vi.fn().mockResolvedValue(undefined),
    };
    mockModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockUser),
    });

    const result = await service.login(DEFAULT_ADMIN_EMAIL, 'MySecurePass123!');
    expect(result.token).toContain('.');
    expect(result.user.email).toBe(DEFAULT_ADMIN_EMAIL);

    const payload = service.verifyToken(result.token);
    expect(payload?.email).toBe(DEFAULT_ADMIN_EMAIL);
    expect(service.verifyToken(`${result.token}tampered`)).toBeNull();
  });

  it('rejects invalid password', async () => {
    const { service, mockModel } = createService();
    const hash = service.hashPassword('CorrectPass!');
    mockModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: DEFAULT_ADMIN_EMAIL,
        name: 'Admin',
        role: 'admin',
        passwordHash: hash,
      }),
    });

    await expect(
      service.login(DEFAULT_ADMIN_EMAIL, 'WrongPass!'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
