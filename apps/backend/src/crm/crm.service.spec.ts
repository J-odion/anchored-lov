import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { CrmService } from './crm.service.js';
import { Contact } from './schemas/contact.schema.js';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';

describe('CrmService', () => {
  let service: CrmService;
  const mockContactModel = {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    find: vi.fn(),
    findByIdAndUpdate: vi.fn(),
  };
  const mockConfigService = {
    get: vi.fn(),
  };
  const mockEmailService = {
    sendLeadEmails: vi.fn().mockResolvedValue(undefined),
    sendBookingEmails: vi.fn().mockResolvedValue(undefined),
    sendNewsletterEmails: vi.fn().mockResolvedValue(undefined),
    sendDirectEmail: vi.fn().mockResolvedValue({ id: 'email_123' }),
  };
  const mockSettingsService = {
    getPaystackSecretKey: vi.fn().mockResolvedValue(null),
    getUsdToNgnRate: vi.fn().mockResolvedValue(1500),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CrmService,
        { provide: getModelToken(Contact.name), useValue: mockContactModel },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: EmailService, useValue: mockEmailService },
        { provide: SettingsService, useValue: mockSettingsService },
      ],
    }).compile();

    service = module.get<CrmService>(CrmService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('uses $setOnInsert for status when creating a lead so clients are not downgraded', async () => {
    const savedContact = {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+2348000000000',
      status: 'client',
    };
    mockContactModel.findOneAndUpdate.mockResolvedValue(savedContact);

    await service.createLead({
      name: 'Jane Doe',
      email: 'Jane@Example.com',
      phone: '+2348000000000',
      service: 'Individual',
      message: 'Hello',
    });

    expect(mockContactModel.findOneAndUpdate).toHaveBeenCalledWith(
      { email: 'jane@example.com' },
      expect.objectContaining({
        $setOnInsert: { status: 'lead' },
      }),
      { new: true, upsert: true },
    );
    expect(mockEmailService.sendLeadEmails).toHaveBeenCalledOnce();
  });

  it('rejects unknown service names in createClient', async () => {
    await expect(
      service.createClient({
        name: 'John',
        email: 'john@example.com',
        service: 'Nonexistent Service',
        paystackReference: 'ref_123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate Paystack references (replay protection)', async () => {
    mockContactModel.findOne.mockResolvedValue({ _id: 'existing' });

    await expect(
      service.createClient({
        name: 'John',
        email: 'john@example.com',
        service: 'Individual Counseling',
        paystackReference: 'ref_used',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
