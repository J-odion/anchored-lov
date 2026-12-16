import { Test, TestingModule } from '@nestjs/testing';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { CrmController } from './crm.controller.js';
import { CrmService } from './crm.service.js';
import { AdminGuard } from '../auth/admin.guard.js';

describe('CrmController', () => {
  let controller: CrmController;
  const mockCrmService = {
    createLead: vi.fn(),
    createClient: vi.fn(),
    getLeads: vi.fn(),
    getClients: vi.fn(),
    getSubscribers: vi.fn(),
    subscribe: vi.fn(),
    updateContactStatus: vi.fn(),
    sendEmailToContact: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CrmController],
      providers: [{ provide: CrmService, useValue: mockCrmService }],
    })
      .overrideGuard(AdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CrmController>(CrmController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
