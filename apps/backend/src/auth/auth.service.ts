import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { AdminUser, AdminUserDocument } from './schemas/admin-user.schema.js';

export interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  role: 'admin' | 'counselor';
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours
export const DEFAULT_ADMIN_EMAIL = 'admin@anchoredlovecounsel.com';
export const DEFAULT_ADMIN_NAME = 'Anchored Love Admin';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(AdminUser.name)
    private readonly adminUserModel: Model<AdminUserDocument>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultAdmin();
  }

  async ensureDefaultAdmin(): Promise<void> {
    const count = await this.adminUserModel.countDocuments().exec();
    if (count > 0) {
      return;
    }

    const email = (
      this.configService.get<string>('DEFAULT_ADMIN_EMAIL') ||
      DEFAULT_ADMIN_EMAIL
    )
      .trim()
      .toLowerCase();
    const password =
      this.configService.get<string>('DEFAULT_ADMIN_PASSWORD') ||
      this.configService.get<string>('ADMIN_API_KEY') ||
      'AnchoredLove2026!';
    const name =
      this.configService.get<string>('DEFAULT_ADMIN_NAME') ||
      DEFAULT_ADMIN_NAME;

    await this.adminUserModel.create({
      email,
      name,
      passwordHash: this.hashPassword(password),
      role: 'admin',
    });

    this.logger.log(`Seeded default admin user: ${email}`);
  }

  hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    const derived = scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return timingSafeEqual(derived, storedBuf);
  }

  private getSigningSecret(): string {
    const secret =
      this.configService.get<string>('ADMIN_TOKEN_SECRET') ||
      this.configService.get<string>('ADMIN_API_KEY');
    if (!secret) {
      throw new InternalServerErrorException(
        'Server authentication configuration is missing.',
      );
    }
    return secret;
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }

  verifyApiKey(apiKey: string): boolean {
    const configuredKey = this.configService.get<string>('ADMIN_API_KEY');
    if (!configuredKey || !apiKey) return false;
    return this.safeEqual(apiKey, configuredKey);
  }

  async login(
    email: string,
    password: string,
  ): Promise<{
    token: string;
    expiresAt: string;
    user: { id: string; email: string; name: string; role: string };
  }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.adminUserModel
      .findOne({ email: normalizedEmail })
      .exec();

    if (!user || !this.verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const now = Math.floor(Date.now() / 1000);
    const payload: TokenPayload = {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role === 'counselor' ? 'counselor' : 'admin',
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    };

    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
      'base64url',
    );
    const signature = createHmac('sha256', this.getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');

    return {
      token: `${encodedPayload}.${signature}`,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async changePassword(
    email: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ updated: boolean }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.adminUserModel
      .findOne({ email: normalizedEmail })
      .exec();
    if (!user || !this.verifyPassword(currentPassword, user.passwordHash)) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.passwordHash = this.hashPassword(newPassword);
    await user.save();
    this.logger.log(`Password updated for admin user: ${user.email}`);
    return { updated: true };
  }

  verifyToken(token: string): TokenPayload | null {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encodedPayload, signature] = parts;
    const expectedSig = createHmac('sha256', this.getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');

    if (!this.safeEqual(signature, expectedSig)) {
      return null;
    }

    try {
      const payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as TokenPayload;
      const now = Math.floor(Date.now() / 1000);
      if (
        (payload.role === 'admin' || payload.role === 'counselor') &&
        typeof payload.exp === 'number' &&
        payload.exp > now
      ) {
        return payload;
      }
      return null;
    } catch {
      return null;
    }
  }

  async listUsers() {
    const users = await this.adminUserModel
      .find()
      .select('email name role lastLoginAt createdAt')
      .sort({ createdAt: 1 })
      .exec();
    return users.map((u: any) => ({
      id: String(u._id),
      email: u.email,
      name: u.name,
      role: u.role,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));
  }

  async createUser(params: {
    email: string;
    name: string;
    password: string;
    role?: 'admin' | 'counselor';
  }) {
    const normalizedEmail = params.email.trim().toLowerCase();
    const existing = await this.adminUserModel
      .findOne({ email: normalizedEmail })
      .exec();
    if (existing) {
      throw new ConflictException('A team account with this email already exists.');
    }

    const created = await this.adminUserModel.create({
      email: normalizedEmail,
      name: params.name.trim(),
      passwordHash: this.hashPassword(params.password),
      role: params.role || 'counselor',
    });

    return {
      id: String(created._id),
      email: created.email,
      name: created.name,
      role: created.role,
    };
  }

  async deleteUser(id: string, requesterEmail?: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }
    const target = await this.adminUserModel.findById(id).exec();
    if (!target) {
      throw new NotFoundException('Team account not found');
    }
    if (requesterEmail && target.email === requesterEmail.toLowerCase()) {
      throw new BadRequestException('You cannot delete your own active account.');
    }
    const totalCount = await this.adminUserModel.countDocuments().exec();
    if (totalCount <= 1) {
      throw new BadRequestException('At least one admin account must remain.');
    }
    await this.adminUserModel.findByIdAndDelete(id).exec();
    return { deleted: true };
  }
}
