import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import axios from 'axios';
import { Project, ProjectDocument } from './schemas/project.schema.js';
import {
  CreateProjectDto,
  UpdateProjectDto,
  UpdateProjectStatusDto,
} from './dto/project.dto.js';
import {
  AddExpenseDto,
  AddTeamMemberDto,
  CreateGoalDto,
  PublicDonationDto,
  RecordDonationDto,
  UpdateGoalDto,
} from './dto/project-items.dto.js';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';

export interface ProjectCashFlow {
  budgetAmount: number;
  totalDonations: number;
  pendingDonationsAmount: number;
  pendingDonationsCount: number;
  totalSpent: number;
  netCashBalance: number;
  budgetRemaining: number;
  fundingGap: number;
  fundingProgressPercent: number;
  budgetUtilizationPercent: number;
  isOverBudget: boolean;
  isCashDeficit: boolean;
}

export function computeCashFlow(project: {
  budgetAmount?: number;
  donations?: { amount: number; paymentStatus?: string }[];
  expenses?: { amount: number }[];
}): ProjectCashFlow {
  const budgetAmount = Number(project.budgetAmount || 0);
  const donations = project.donations || [];
  const approvedDonations = donations.filter(
    (d) => !d.paymentStatus || d.paymentStatus === 'approved',
  );
  const pendingDonations = donations.filter(
    (d) => d.paymentStatus === 'pending',
  );
  const totalDonations = approvedDonations.reduce(
    (sum, d) => sum + Number(d.amount || 0),
    0,
  );
  const pendingDonationsAmount = pendingDonations.reduce(
    (sum, d) => sum + Number(d.amount || 0),
    0,
  );
  const totalSpent = (project.expenses || []).reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0,
  );
  const netCashBalance = totalDonations - totalSpent;
  const budgetRemaining = budgetAmount - totalSpent;
  const fundingGap = Math.max(0, budgetAmount - totalDonations);
  const fundingProgressPercent =
    budgetAmount > 0
      ? Math.min(100, Math.round((totalDonations / budgetAmount) * 100))
      : 0;
  const budgetUtilizationPercent =
    budgetAmount > 0 ? Math.round((totalSpent / budgetAmount) * 100) : 0;

  return {
    budgetAmount,
    totalDonations,
    pendingDonationsAmount,
    pendingDonationsCount: pendingDonations.length,
    totalSpent,
    netCashBalance,
    budgetRemaining,
    fundingGap,
    fundingProgressPercent,
    budgetUtilizationPercent,
    isOverBudget: budgetAmount > 0 && totalSpent > budgetAmount,
    isCashDeficit: totalSpent > totalDonations,
  };
}

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly settingsService: SettingsService,
  ) {}

  private assertValidId(id: string, label = 'ID'): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid ${label}`);
    }
  }

  private toSlug(name: string): string {
    const base = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${base || 'project'}-${Date.now().toString(36).slice(-4)}`;
  }

  private serializeAdmin(doc: ProjectDocument | any) {
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
    return {
      ...obj,
      cashFlow: computeCashFlow(obj),
    };
  }

  private serializePublic(doc: ProjectDocument | any) {
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
    const cashFlow = computeCashFlow(obj);
    return {
      _id: obj._id,
      name: obj.name,
      slug: obj.slug,
      proposedDate: obj.proposedDate,
      description: obj.description,
      status: obj.status,
      budgetAmount: obj.budgetAmount,
      goals: (obj.goals || []).map((g: any) => ({
        _id: g._id,
        title: g.title,
        description: g.description,
        completed: g.completed,
      })),
      coreTeam: (obj.coreTeam || []).map((m: any) => ({
        _id: m._id,
        name: m.name,
        role: m.role,
      })),
      donationsCount: (obj.donations || []).length,
      recentDonations: (obj.donations || [])
        .slice(-5)
        .reverse()
        .map((d: any) => ({
          _id: d._id,
          donorName: d.anonymous ? 'Anonymous Supporter' : d.donorName,
          amount: d.amount,
          note: d.note,
          createdAt: d.createdAt,
        })),
      completionReview: obj.completionReview,
      completedAt: obj.completedAt,
      statusReason: obj.statusReason,
      postponedToDate: obj.postponedToDate,
      publishedAt: obj.publishedAt,
      cashFlow,
    };
  }

  async create(dto: CreateProjectDto) {
    const status = dto.status || 'draft';
    if (status === 'published' && !dto.description?.trim()) {
      throw new BadRequestException(
        'A project description is required before publishing.',
      );
    }

    const created = await this.projectModel.create({
      name: dto.name.trim(),
      slug: this.toSlug(dto.name),
      proposedDate: dto.proposedDate,
      description: dto.description?.trim() || '',
      budgetAmount: dto.budgetAmount ?? 0,
      status,
      ...(status === 'published' ? { publishedAt: new Date() } : {}),
    });

    return this.serializeAdmin(created);
  }

  async findAllAdmin() {
    const projects = await this.projectModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
    return projects.map((p) => this.serializeAdmin(p));
  }

  async findPublic() {
    const projects = await this.projectModel
      .find({ status: { $in: ['published', 'completed', 'postponed'] } })
      .sort({ publishedAt: -1, createdAt: -1 })
      .exec();
    return projects.map((p) => this.serializePublic(p));
  }

  async findOneAdmin(id: string) {
    this.assertValidId(id, 'project ID');
    const project = await this.projectModel.findById(id).exec();
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return this.serializeAdmin(project);
  }

  async update(id: string, dto: UpdateProjectDto) {
    this.assertValidId(id, 'project ID');
    const updates: Record<string, any> = {};
    if (dto.name !== undefined) updates.name = dto.name.trim();
    if (dto.proposedDate !== undefined) updates.proposedDate = dto.proposedDate;
    if (dto.description !== undefined)
      updates.description = dto.description.trim();
    if (dto.budgetAmount !== undefined) updates.budgetAmount = dto.budgetAmount;

    const updated = await this.projectModel
      .findByIdAndUpdate(id, { $set: updates }, { new: true })
      .exec();
    if (!updated) {
      throw new NotFoundException('Project not found');
    }
    return this.serializeAdmin(updated);
  }

  async updateStatus(id: string, dto: UpdateProjectStatusDto) {
    this.assertValidId(id, 'project ID');
    const project = await this.projectModel.findById(id).exec();
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (dto.status === 'published') {
      if (!project.name?.trim() || !project.proposedDate?.trim()) {
        throw new BadRequestException(
          'Project name and proposed date are required to publish.',
        );
      }
      if (!project.description?.trim()) {
        throw new BadRequestException(
          'Add a project description before publishing.',
        );
      }
      project.status = 'published';
      if (!project.publishedAt) {
        project.publishedAt = new Date();
      }
      project.statusReason = undefined;
    } else if (dto.status === 'completed') {
      const review = dto.completionReview?.trim();
      if (!review || review.length < 10) {
        throw new BadRequestException(
          'A completion review (at least 10 characters) is required when marking a project as completed.',
        );
      }
      project.status = 'completed';
      project.completionReview = review;
      project.completedAt = new Date();
      project.statusReason = undefined;
    } else if (dto.status === 'canceled' || dto.status === 'postponed') {
      const reason = dto.statusReason?.trim();
      if (!reason || reason.length < 5) {
        throw new BadRequestException(
          `A reason (at least 5 characters) is required when marking a project as ${dto.status}.`,
        );
      }
      project.status = dto.status;
      project.statusReason = reason;
      if (dto.status === 'postponed' && dto.postponedToDate) {
        project.postponedToDate = dto.postponedToDate;
        project.proposedDate = dto.postponedToDate;
      }
    } else if (dto.status === 'draft') {
      project.status = 'draft';
    }

    await project.save();
    return this.serializeAdmin(project);
  }

  async deleteProject(id: string) {
    this.assertValidId(id, 'project ID');
    const deleted = await this.projectModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException('Project not found');
    }
    return { deleted: true, id };
  }

  // --- Goals (one goal per creation) ---
  async addGoal(projectId: string, dto: CreateGoalDto) {
    this.assertValidId(projectId, 'project ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        {
          $push: {
            goals: {
              title: dto.title.trim(),
              description: dto.description?.trim() || '',
              completed: false,
            },
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  async updateGoal(projectId: string, goalId: string, dto: UpdateGoalDto) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(goalId, 'goal ID');

    const project = await this.projectModel.findById(projectId).exec();
    if (!project) throw new NotFoundException('Project not found');

    const goal = project.goals.find((g) => String(g._id) === goalId);
    if (!goal) throw new NotFoundException('Goal not found');

    if (dto.title !== undefined) goal.title = dto.title.trim();
    if (dto.description !== undefined)
      goal.description = dto.description.trim();
    if (dto.completed !== undefined) goal.completed = dto.completed;

    await project.save();
    return this.serializeAdmin(project);
  }

  async removeGoal(projectId: string, goalId: string) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(goalId, 'goal ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        { $pull: { goals: { _id: new Types.ObjectId(goalId) } } },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  // --- Core Team ---
  async addTeamMember(projectId: string, dto: AddTeamMemberDto) {
    this.assertValidId(projectId, 'project ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        {
          $push: {
            coreTeam: {
              name: dto.name.trim(),
              role: dto.role.trim(),
              email: dto.email?.trim().toLowerCase(),
              phone: dto.phone?.trim(),
            },
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  async removeTeamMember(projectId: string, memberId: string) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(memberId, 'team member ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        { $pull: { coreTeam: { _id: new Types.ObjectId(memberId) } } },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  // --- Expenses (Cash Outflow) ---
  async addExpense(projectId: string, dto: AddExpenseDto) {
    this.assertValidId(projectId, 'project ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        {
          $push: {
            expenses: {
              title: dto.title.trim(),
              category: dto.category.trim(),
              amount: dto.amount,
              date: dto.date,
              notes: dto.notes?.trim() || '',
            },
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  async removeExpense(projectId: string, expenseId: string) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(expenseId, 'expense ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        { $pull: { expenses: { _id: new Types.ObjectId(expenseId) } } },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }

  // --- Donations (Cash Inflow) ---
  async recordDonation(projectId: string, dto: RecordDonationDto) {
    this.assertValidId(projectId, 'project ID');

    if (dto.paystackReference) {
      const existing = await this.projectModel.findOne({
        'donations.paystackReference': dto.paystackReference.trim(),
      });
      if (existing) {
        throw new ConflictException(
          'This payment reference has already been recorded.',
        );
      }
    }

    const paymentMethod = dto.paymentMethod || 'bank_transfer';
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        {
          $push: {
            donations: {
              donorName: dto.donorName.trim(),
              donorEmail: dto.donorEmail?.trim().toLowerCase(),
              amount: dto.amount,
              paymentMethod,
              paystackReference: dto.paystackReference?.trim(),
              note: dto.note?.trim() || '',
              anonymous: dto.anonymous ?? false,
            },
          },
        },
        { new: true },
      )
      .exec();

    if (!updated) throw new NotFoundException('Project not found');

    await this.emailService.sendDonationEmails({
      projectName: updated.name,
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail?.trim().toLowerCase(),
      amount: dto.amount,
      paymentMethod,
      paystackReference: dto.paystackReference?.trim(),
      note: dto.note?.trim(),
    });

    return this.serializeAdmin(updated);
  }

  async recordPublicDonation(projectId: string, dto: PublicDonationDto) {
    this.assertValidId(projectId, 'project ID');

    const project = await this.projectModel.findById(projectId).exec();
    if (!project) throw new NotFoundException('Project not found');
    if (project.status !== 'published') {
      throw new BadRequestException(
        'Donations can only be made to published projects.',
      );
    }

    const paymentMethod = dto.paymentMethod || 'paystack';
    let reference = dto.paystackReference?.trim() || '';
    let verifiedAmountNgn = dto.amount;
    let paymentStatus: 'pending' | 'approved' = 'approved';

    if (paymentMethod === 'bank_transfer') {
      paymentStatus = 'pending';
      if (!reference) {
        reference = `BT-CAUSE-${Date.now().toString(36).toUpperCase()}`;
      }
      const existing = await this.projectModel.findOne({
        'donations.paystackReference': reference,
      });
      if (existing) {
        throw new ConflictException(
          'This transfer reference has already been submitted.',
        );
      }
    } else {
      if (!reference) {
        throw new BadRequestException(
          'Payment reference is required for Paystack donations.',
        );
      }

      const existing = await this.projectModel.findOne({
        'donations.paystackReference': reference,
      });
      if (existing) {
        throw new ConflictException(
          'This payment reference has already been recorded.',
        );
      }

      const secretKey = await this.settingsService.getPaystackSecretKey();
      const isProduction =
        this.configService.get<string>('NODE_ENV') === 'production';

      if (!secretKey) {
        if (isProduction) {
          throw new InternalServerErrorException(
            'Payment verification is not configured on the server.',
          );
        }
        this.logger.warn(
          'PAYSTACK_SECRET_KEY not set — skipping live Paystack verification for donation in non-production mode.',
        );
      } else {
        try {
          const safeRef = encodeURIComponent(reference);
          const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${safeRef}`,
            {
              headers: { Authorization: `Bearer ${secretKey}` },
            },
          );
          const tx = response.data?.data;
          if (!tx || tx.status !== 'success') {
            throw new BadRequestException(
              `Donation payment verification failed: ${tx?.status ?? 'unknown'}`,
            );
          }
          if (typeof tx.amount !== 'number' || tx.amount < 10000) {
            throw new BadRequestException('Invalid verified donation amount.');
          }
          verifiedAmountNgn = tx.amount / 100;
        } catch (error) {
          if (error instanceof BadRequestException) throw error;
          this.logger.error('Failed to verify Paystack donation reference', error);
          throw new BadRequestException('Donation payment verification failed.');
        }
      }
    }

    project.donations.push({
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail.trim().toLowerCase(),
      amount: verifiedAmountNgn,
      paymentMethod,
      paymentStatus,
      paystackReference: reference,
      note: dto.note?.trim() || '',
      anonymous: dto.anonymous ?? false,
    });
    await project.save();

    await this.emailService.sendDonationEmails({
      projectName: project.name,
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail.trim().toLowerCase(),
      amount: verifiedAmountNgn,
      paymentMethod,
      paystackReference: reference,
      note: dto.note?.trim(),
    });

    return this.serializePublic(project);
  }

  async updateDonationStatus(
    projectId: string,
    donationId: string,
    paymentStatus: 'approved' | 'pending' | 'rejected',
  ) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(donationId, 'donation ID');

    const project = await this.projectModel.findById(projectId).exec();
    if (!project) throw new NotFoundException('Project not found');

    const donation = project.donations.find(
      (d) => String(d._id) === donationId,
    );
    if (!donation) throw new NotFoundException('Donation not found');

    donation.paymentStatus = paymentStatus;
    await project.save();
    return this.serializeAdmin(project);
  }

  async recordVerifiedDonationFromWebhook(params: {
    projectId: string;
    donorName: string;
    donorEmail?: string;
    amount: number;
    paystackReference: string;
    note?: string;
    anonymous?: boolean;
  }): Promise<{ recorded: boolean }> {
    if (!Types.ObjectId.isValid(params.projectId)) {
      return { recorded: false };
    }
    const reference = params.paystackReference.trim();
    const existing = await this.projectModel.findOne({
      'donations.paystackReference': reference,
    });
    if (existing) {
      return { recorded: false };
    }

    const project = await this.projectModel.findById(params.projectId).exec();
    if (!project) {
      return { recorded: false };
    }

    project.donations.push({
      donorName: params.donorName.trim() || 'Supporter',
      donorEmail: params.donorEmail?.trim().toLowerCase(),
      amount: params.amount,
      paymentMethod: 'paystack',
      paystackReference: reference,
      note: params.note?.trim() || '',
      anonymous: Boolean(params.anonymous),
    });
    await project.save();

    await this.emailService.sendDonationEmails({
      projectName: project.name,
      donorName: params.donorName.trim() || 'Supporter',
      donorEmail: params.donorEmail?.trim().toLowerCase(),
      amount: params.amount,
      paymentMethod: 'paystack',
      paystackReference: reference,
      note: params.note?.trim(),
    });

    return { recorded: true };
  }

  async removeDonation(projectId: string, donationId: string) {
    this.assertValidId(projectId, 'project ID');
    this.assertValidId(donationId, 'donation ID');
    const updated = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        { $pull: { donations: { _id: new Types.ObjectId(donationId) } } },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Project not found');
    return this.serializeAdmin(updated);
  }
}
