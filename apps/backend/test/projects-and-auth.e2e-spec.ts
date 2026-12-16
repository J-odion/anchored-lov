import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService, DEFAULT_ADMIN_EMAIL } from '../src/auth/auth.service.js';
import { AdminGuard } from '../src/auth/admin.guard.js';
import { AdminUser } from '../src/auth/schemas/admin-user.schema.js';
import { ProjectsController } from '../src/projects/projects.controller.js';
import { ProjectsService } from '../src/projects/projects.service.js';
import { Project } from '../src/projects/schemas/project.schema.js';
import { EmailService } from '../src/email/email.service.js';
import { SettingsService } from '../src/settings/settings.service.js';

describe('End-to-End Admin Auth & Projects Lifecycle (HTTP)', () => {
  let app: INestApplication;
  const adminUsers: any[] = [];
  const projectsStore: any[] = [];

  const createInMemoryProjectDoc = (raw: any) => {
    const doc: any = {
      ...raw,
      _id: raw._id || new Types.ObjectId(),
      goals: raw.goals || [],
      coreTeam: raw.coreTeam || [],
      expenses: raw.expenses || [],
      donations: raw.donations || [],
      createdAt: raw.createdAt || new Date(),
      async save() {
        const idx = projectsStore.findIndex(
          (p) => String(p._id) === String(doc._id),
        );
        if (idx >= 0) projectsStore[idx] = doc;
        else projectsStore.push(doc);
        return doc;
      },
      toObject() {
        const { save: _s, toObject: _t, ...rest } = doc;
        return rest;
      },
    };
    return doc;
  };

  const mockAdminUserModel = {
    countDocuments: () => ({ exec: async () => adminUsers.length }),
    create: async (data: any) => {
      const user = {
        ...data,
        _id: new Types.ObjectId(),
        async save() {
          return user;
        },
      };
      adminUsers.push(user);
      return user;
    },
    findOne: ({ email }: { email: string }) => ({
      exec: async () => adminUsers.find((u) => u.email === email) || null,
    }),
  };

  const mockProjectModel = {
    create: async (data: any) => {
      const doc = createInMemoryProjectDoc(data);
      projectsStore.push(doc);
      return doc;
    },
    find: (query: any = {}) => ({
      sort: () => ({
        exec: async () => {
          if (query?.status?.$in) {
            return projectsStore.filter((p) =>
              query.status.$in.includes(p.status),
            );
          }
          return [...projectsStore];
        },
      }),
    }),
    findById: (id: string) => ({
      exec: async () =>
        projectsStore.find((p) => String(p._id) === String(id)) || null,
    }),
    findOne: async (query: any) => {
      const ref = query?.['donations.paystackReference'];
      if (ref) {
        return (
          projectsStore.find((p) =>
            p.donations.some((d: any) => d.paystackReference === ref),
          ) || null
        );
      }
      return null;
    },
    findByIdAndUpdate: (id: string, update: any) => ({
      exec: async () => {
        const doc = projectsStore.find((p) => String(p._id) === String(id));
        if (!doc) return null;
        if (update.$set) {
          Object.assign(doc, update.$set);
        }
        if (update.$push) {
          for (const [key, val] of Object.entries(update.$push)) {
            doc[key].push({ _id: new Types.ObjectId(), ...(val as any) });
          }
        }
        if (update.$pull) {
          for (const [key, cond] of Object.entries(update.$pull)) {
            const targetId = String((cond as any)._id);
            doc[key] = doc[key].filter(
              (item: any) => String(item._id) !== targetId,
            );
          }
        }
        return doc;
      },
    }),
    findByIdAndDelete: (id: string) => ({
      exec: async () => {
        const idx = projectsStore.findIndex(
          (p) => String(p._id) === String(id),
        );
        if (idx < 0) return null;
        return projectsStore.splice(idx, 1)[0];
      },
    }),
  };

  beforeAll(async () => {
    const configMap: Record<string, string> = {
      ADMIN_API_KEY: 'test-admin-secret-key',
      DEFAULT_ADMIN_PASSWORD: 'TestAdminPassword123!',
    };
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AuthController, ProjectsController],
      providers: [
        AuthService,
        AdminGuard,
        ProjectsService,
        {
          provide: ConfigService,
          useValue: { get: (k: string) => configMap[k] },
        },
        { provide: getModelToken(AdminUser.name), useValue: mockAdminUserModel },
        { provide: getModelToken(Project.name), useValue: mockProjectModel },
        {
          provide: EmailService,
          useValue: {
            sendDonationEmails: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: SettingsService,
          useValue: {
            getPaystackSecretKey: vi.fn().mockResolvedValue(null),
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('runs full admin login -> draft -> goals -> team -> budget/cashflow -> publish -> public donation -> enforced completion review', async () => {
    // 1. Unauthenticated access to admin projects is blocked
    await request(app.getHttpServer()).get('/projects').expect(401);

    // 2. Login as seeded default admin user
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: DEFAULT_ADMIN_EMAIL,
        password: 'TestAdminPassword123!',
      })
      .expect(201);

    const token = loginRes.body.token;
    expect(token).toBeTruthy();

    // 3. Create project as draft
    const createRes = await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Anchored Families Outreach',
        proposedDate: '2026-12-28',
        description: 'Community counseling outreach for 60 families.',
        budgetAmount: 500000,
        status: 'draft',
      })
      .expect(201);

    const projectId = createRes.body._id;
    expect(createRes.body.status).toBe('draft');

    // Draft should NOT appear in public projects
    const publicBefore = await request(app.getHttpServer())
      .get('/projects/public')
      .expect(200);
    expect(publicBefore.body).toHaveLength(0);

    // 4. Create multiple goals (one per creation)
    await request(app.getHttpServer())
      .post(`/projects/${projectId}/goals`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Host 60 families' })
      .expect(201);

    const goal2Res = await request(app.getHttpServer())
      .post(`/projects/${projectId}/goals`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Distribute 60 family workbooks' })
      .expect(201);
    expect(goal2Res.body.goals).toHaveLength(2);

    // 5. Add core team member
    const teamRes = await request(app.getHttpServer())
      .post(`/projects/${projectId}/team`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Grace Adeyemi',
        role: 'Lead Counselor',
        email: 'grace@anchoredlovecounsel.com',
      })
      .expect(201);
    expect(teamRes.body.coreTeam).toHaveLength(1);

    // 6. Publish project
    await request(app.getHttpServer())
      .patch(`/projects/${projectId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'published' })
      .expect(200);

    // Published project now appears publicly
    const publicAfter = await request(app.getHttpServer())
      .get('/projects/public')
      .expect(200);
    expect(publicAfter.body).toHaveLength(1);

    // 7. Record admin donation + public donation + expense and verify computed cash flow
    await request(app.getHttpServer())
      .post(`/projects/${projectId}/donations`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        donorName: 'Emmanuel O.',
        amount: 200000,
        paymentMethod: 'bank_transfer',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/projects/${projectId}/donations/public`)
      .send({
        donorName: 'Sarah K.',
        donorEmail: 'sarah@example.com',
        amount: 100000,
        paystackReference: 'cause_ref_12345',
      })
      .expect(201);

    const expenseRes = await request(app.getHttpServer())
      .post(`/projects/${projectId}/expenses`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Hall Booking',
        category: 'Venue',
        amount: 120000,
        date: '2026-12-15',
      })
      .expect(201);

    expect(expenseRes.body.cashFlow).toMatchObject({
      budgetAmount: 500000,
      totalDonations: 300000,
      totalSpent: 120000,
      netCashBalance: 180000,
      budgetRemaining: 380000,
      fundingGap: 200000,
      fundingProgressPercent: 60,
      isOverBudget: false,
      isCashDeficit: false,
    });

    // 8. Enforced completion review: reject without review, accept with review
    await request(app.getHttpServer())
      .patch(`/projects/${projectId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' })
      .expect(400);

    const completedRes = await request(app.getHttpServer())
      .patch(`/projects/${projectId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'completed',
        completionReview:
          'All 60 families attended, goals were met under budget, and 18 families signed up for follow-up counseling.',
      })
      .expect(200);

    expect(completedRes.body.status).toBe('completed');
    expect(completedRes.body.completionReview).toContain('60 families');
  });
});
