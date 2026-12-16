import {
  Injectable,
  Logger,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Contact, ContactDocument } from './schemas/contact.schema.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { CreateSubscriberDto } from './dto/create-subscriber.dto.js';
import { SendEmailDto } from './dto/send-email.dto.js';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { getExpectedAmountKobo } from './pricing.js';
import axios from 'axios';

@Injectable()
export class CrmService {
  private readonly logger = new Logger(CrmService.name);

  constructor(
    @InjectModel(Contact.name) private contactModel: Model<ContactDocument>,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly settingsService: SettingsService,
  ) {}

  async createLead(createLeadDto: CreateLeadDto): Promise<Contact> {
    const normalizedEmail = createLeadDto.email.trim().toLowerCase();

    // Use $setOnInsert for status so existing paying clients are never downgraded to 'lead'
    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name: createLeadDto.name,
          ...(createLeadDto.phone ? { phone: createLeadDto.phone } : {}),
        },
        $setOnInsert: {
          status: 'lead',
        },
        $push: {
          inquiries: {
            service: createLeadDto.service,
            message: createLeadDto.message,
          },
        },
      },
      { new: true, upsert: true },
    );

    await this.emailService.sendLeadEmails({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      service: createLeadDto.service,
      message: createLeadDto.message,
    });

    return contact;
  }

  async createClient(createClientDto: CreateClientDto): Promise<Contact> {
    const normalizedEmail = createClientDto.email.trim().toLowerCase();

    // Validate service & expected price server-side
    const exchangeRate = await this.settingsService.getUsdToNgnRate();
    const expectedAmountKobo = getExpectedAmountKobo(
      createClientDto.service,
      exchangeRate,
    );
    if (expectedAmountKobo === null) {
      throw new BadRequestException(
        `Unknown service selected: ${createClientDto.service}`,
      );
    }

    const paymentMethod = createClientDto.paymentMethod || 'paystack';
    let reference = createClientDto.paystackReference?.trim() || '';
    let verifiedAmountNgn = expectedAmountKobo / 100;
    let paymentStatus: 'pending' | 'approved' = 'approved';

    if (paymentMethod === 'bank_transfer') {
      paymentStatus = 'pending';
      if (!reference) {
        reference = `BT-${Date.now().toString(36).toUpperCase()}`;
      }
      const existingBooking = await this.contactModel.findOne({
        'bookings.paystackReference': reference,
      });
      if (existingBooking) {
        throw new ConflictException(
          'This transfer reference has already been submitted.',
        );
      }
    } else {
      if (!reference) {
        throw new BadRequestException(
          'Payment reference is required for Paystack bookings.',
        );
      }

      // Check for replay attacks
      const existingBooking = await this.contactModel.findOne({
        'bookings.paystackReference': reference,
      });
      if (existingBooking) {
        throw new ConflictException(
          'Payment reference already used for a booking.',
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
          'PAYSTACK_SECRET_KEY is not set — skipping live Paystack verification in non-production mode.',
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
              `Payment verification failed: Status is ${tx?.status ?? 'unknown'}`,
            );
          }
          if (tx.currency && tx.currency !== 'NGN') {
            throw new BadRequestException(
              `Unexpected payment currency: ${tx.currency}`,
            );
          }
          if (typeof tx.amount !== 'number' || tx.amount < expectedAmountKobo) {
            throw new BadRequestException(
              'Verified payment amount does not match the selected service.',
            );
          }
          verifiedAmountNgn = tx.amount / 100;
        } catch (error) {
          if (error instanceof BadRequestException) throw error;
          this.logger.error('Failed to verify Paystack reference', error);
          throw new BadRequestException('Payment verification process failed.');
        }
      }
    }

    const booking = {
      service: createClientDto.service,
      sessionType: createClientDto.sessionType,
      preferredDate: createClientDto.preferredDate,
      preferredTime: createClientDto.preferredTime,
      needs: createClientDto.needs,
      paystackReference: reference,
      paymentMethod,
      paymentStatus,
      transferNote: createClientDto.transferNote?.trim() || undefined,
      ...(paymentStatus === 'approved' ? { paymentApprovedAt: new Date() } : {}),
      amountPaid: verifiedAmountNgn,
    };

    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name: createClientDto.name,
          phone: createClientDto.phone,
          location: createClientDto.location,
          status: 'client',
        },
        $push: {
          bookings: booking,
        },
      },
      { new: true, upsert: true },
    );

    await this.emailService.sendBookingEmails(
      {
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        location: contact.location,
      },
      booking,
    );

    return contact;
  }

  async getLeads(): Promise<Contact[]> {
    return this.contactModel
      .find({ status: 'lead' })
      .sort({ updatedAt: -1 })
      .exec();
  }

  async getClients(): Promise<Contact[]> {
    return this.contactModel
      .find({ status: 'client' })
      .sort({ updatedAt: -1 })
      .exec();
  }

  async getSubscribers(): Promise<Contact[]> {
    return this.contactModel
      .find({ isSubscriber: true })
      .sort({ updatedAt: -1 })
      .exec();
  }

  async updateContactStatus(
    id: string,
    status: 'lead' | 'client',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const updated = await this.contactModel
      .findByIdAndUpdate(id, { $set: { status } }, { new: true })
      .exec();
    if (!updated) {
      throw new NotFoundException('Contact not found');
    }
    return updated;
  }

  async sendEmailToContact(dto: SendEmailDto) {
    const normalizedEmail = dto.to.trim().toLowerCase();
    const { id } = await this.emailService.sendDirectEmail({
      to: normalizedEmail,
      recipientName: dto.recipientName,
      subject: dto.subject,
      message: dto.message,
    });

    await this.contactModel
      .findOneAndUpdate(
        { email: normalizedEmail },
        {
          $push: {
            emailLogs: {
              subject: dto.subject,
              message: dto.message,
              resendId: id ?? undefined,
              sentAt: new Date(),
            },
          },
        },
      )
      .exec();

    return { sent: true, id };
  }

  async updateBookingPaymentStatus(
    contactId: string,
    reference: string,
    paymentStatus: 'approved' | 'pending' | 'rejected',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(contactId)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const contact = await this.contactModel.findById(contactId).exec();
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    const booking = contact.bookings.find(
      (b) => b.paystackReference === reference,
    );
    if (!booking) {
      throw new NotFoundException('Booking not found for this reference');
    }

    const wasApproved = booking.paymentStatus === 'approved';
    booking.paymentStatus = paymentStatus;
    if (paymentStatus === 'approved') {
      booking.paymentApprovedAt = new Date();
    }
    await contact.save();

    if (paymentStatus === 'approved' && !wasApproved) {
      await this.emailService.sendPaymentApprovedEmail(
        { name: contact.name, email: contact.email },
        booking,
      );
    }

    return contact;
  }

  async addClinicalNote(id: string, content: string, author = 'Admin') {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const updated = await this.contactModel
      .findByIdAndUpdate(
        id,
        {
          $push: {
            clinicalNotes: {
              content: content.trim(),
              author,
              createdAt: new Date(),
            },
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) {
      throw new NotFoundException('Contact not found');
    }
    return updated;
  }

  async recordVerifiedBookingFromWebhook(params: {
    email: string;
    name: string;
    phone?: string;
    location?: string;
    service: string;
    sessionType?: string;
    preferredDate?: string;
    preferredTime?: string;
    needs?: string;
    paystackReference: string;
    amountPaid: number;
  }): Promise<{ recorded: boolean }> {
    const reference = params.paystackReference.trim();
    const existing = await this.contactModel.findOne({
      'bookings.paystackReference': reference,
    });
    if (existing) {
      return { recorded: false };
    }

    const normalizedEmail = params.email.trim().toLowerCase();
    const booking = {
      service: params.service,
      sessionType: params.sessionType || 'Online (Zoom/Google Meet)',
      preferredDate: params.preferredDate,
      preferredTime: params.preferredTime,
      needs: params.needs,
      paystackReference: reference,
      amountPaid: params.amountPaid,
    };

    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name: params.name,
          ...(params.phone ? { phone: params.phone } : {}),
          ...(params.location ? { location: params.location } : {}),
          status: 'client',
        },
        $push: { bookings: booking },
      },
      { new: true, upsert: true },
    );

    await this.emailService.sendBookingEmails(
      {
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        location: contact.location,
      },
      booking,
    );

    return { recorded: true };
  }

  async subscribe(createSubscriberDto: CreateSubscriberDto): Promise<Contact> {
    const normalizedEmail = createSubscriberDto.email.trim().toLowerCase();
    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      { $set: { isSubscriber: true } },
      { new: true, upsert: true },
    );

    await this.emailService.sendNewsletterEmails(contact.email);

    return contact;
  }
}
