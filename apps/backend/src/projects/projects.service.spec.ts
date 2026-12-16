import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ProjectsService, computeCashFlow } from './projects.service.js';
import { Project } from './schemas/project.schema.js';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';

describe('ProjectsService', () => {
  let service: ProjectsService;
  const mockProjectModel = {
    create: vi.fn(),
    find: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    findOne: vi.fn(),
  };
  const mockConfigService = {
    get: vi.fn(),
  };
  const mockEmailService = {
    sendDonationEmails: vi.fn().mockResolvedValue(undefined),
  };
  const mockSettingsService = {
    getPaystackSecretKey: vi.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        { provide: getModelToken(Project.name), useValue: mockProjectModel },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: EmailService, useValue: mockEmailService },
        { provide: SettingsService, useValue: mockSettingsService },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
  });

  it('computes cash and spending flow accurately including deficit and over-budget flags', () => {
    const cf = computeCashFlow({
      budgetAmount: 500000,
      donations: [{ amount: 200000 }, { amount: 150000 }],
      expenses: [{ amount: 400000 }, { amount: 150000 }],
    });

    expect(cf.totalDonations).toBe(350000);
    expect(cf.totalSpent).toBe(550000);
    expect(cf.netCashBalance).toBe(-200000);
    expect(cf.budgetRemaining).toBe(-50000);
    expect(cf.fundingGap).toBe(150000);
    expect(cf.fundingProgressPercent).toBe(70);
    expect(cf.budgetUtilizationPercent).toBe(110);
    expect(cf.isOverBudget).toBe(true);
    expect(cf.isCashDeficit).toBe(true);
  });

  it('rejects publishing a project without a description', async () => {
    await expect(
      service.create({
        name: 'Community Retreat',
        proposedDate: '2026-12-20',
        status: 'published',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces a completion review when marking a project as completed', async () => {
    const id = new Types.ObjectId().toString();
    const doc = {
      _id: id,
      name: 'Retreat',
      proposedDate: '2026-12-20',
      description: 'Annual couples retreat',
      status: 'published',
      budgetAmount: 100000,
      goals: [],
      coreTeam: [],
      expenses: [],
      donations: [],
      save: vi.fn().mockResolvedValue(undefined),
      toObject() {
        return { ...this };
      },
    };
    mockProjectModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(doc),
    });

    await expect(
      service.updateStatus(id, { status: 'completed', completionReview: 'short' }),
    ).rejects.toThrow(BadRequestException);

    const completed = await service.updateStatus(id, {
      status: 'completed',
      completionReview: 'Successfully hosted 45 couples with overwhelmingly positive feedback.',
    });
    expect(completed.status).toBe('completed');
    expect(completed.completionReview).toContain('45 couples');
  });

  it('enforces a reason when canceling or postponing a project', async () => {
    const id = new Types.ObjectId().toString();
    const doc = {
      _id: id,
      name: 'Youth Workshop',
      proposedDate: '2026-12-20',
      description: 'Workshop for young adults',
      status: 'published',
      budgetAmount: 50000,
      goals: [],
      coreTeam: [],
      expenses: [],
      donations: [],
      save: vi.fn().mockResolvedValue(undefined),
      toObject() {
        return { ...this };
      },
    };
    mockProjectModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(doc),
    });

    await expect(
      service.updateStatus(id, { status: 'canceled' }),
    ).rejects.toThrow(BadRequestException);

    const postponed = await service.updateStatus(id, {
      status: 'postponed',
      statusReason: 'Venue undergoing renovation',
      postponedToDate: '2027-01-15',
    });
    expect(postponed.status).toBe('postponed');
    expect(postponed.statusReason).toBe('Venue undergoing renovation');
    expect(postponed.proposedDate).toBe('2027-01-15');
  });

  it('rejects duplicate Paystack reference on donation recording', async () => {
    const id = new Types.ObjectId().toString();
    mockProjectModel.findOne.mockResolvedValue({ _id: id });

    await expect(
      service.recordDonation(id, {
        donorName: 'Ada',
        amount: 25000,
        paystackReference: 'dup_ref',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks public donations to draft projects', async () => {
    const id = new Types.ObjectId().toString();
    mockProjectModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: id,
        status: 'draft',
      }),
    });

    await expect(
      service.recordPublicDonation(id, {
        donorName: 'Chidi',
        donorEmail: 'chidi@example.com',
        amount: 10000,
        paystackReference: 'ref_001',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
