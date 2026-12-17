import {
  Injectable,
  Logger,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Contact, ContactDocument } from './schemas/contact.schema.js';
import {
  EmailCampaign,
  EmailCampaignDocument,
} from './schemas/email-campaign.schema.js';
import {
  FormSubmission,
  FormSubmissionDocument,
  IntakeForm,
  IntakeFormDocument,
} from './schemas/intake-form.schema.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { CreateSubscriberDto } from './dto/create-subscriber.dto.js';
import { SendEmailDto } from './dto/send-email.dto.js';
import {
  AddActivityDto,
  CreateBookingIntentDto,
  ImportContactsDto,
  RefundBookingDto,
  SendCampaignDto,
  SubmitFormDto,
  UpdateBookingSessionDto,
  UpdateContactDto,
  UpsertFormDto,
} from './dto/crm-extended.dto.js';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { getExpectedAmountKobo } from './pricing.js';
import axios from 'axios';

@Injectable()
export class CrmService implements OnModuleInit {
  private readonly logger = new Logger(CrmService.name);

  constructor(
    @InjectModel(Contact.name) private contactModel: Model<ContactDocument>,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly settingsService: SettingsService,
    @Optional()
    @InjectModel(EmailCampaign.name)
    private campaignModel?: Model<EmailCampaignDocument>,
    @Optional()
    @InjectModel(IntakeForm.name)
    private intakeFormModel?: Model<IntakeFormDocument>,
    @Optional()
    @InjectModel(FormSubmission.name)
    private formSubmissionModel?: Model<FormSubmissionDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedDefaultForms();
  }

  private async seedDefaultForms(): Promise<void> {
    if (!this.intakeFormModel) return;
    try {
      const count = await this.intakeFormModel.countDocuments().exec();
      if (count > 0) return;

      await this.intakeFormModel.insertMany([
        {
          slug: 'pre-counseling-intake',
          title: 'Pre-Counseling Intake Form',
          description:
            'Please complete this confidential form prior to your first Anchored Love session so your counselor can prepare thoughtfully.',
          isActive: true,
          isSystem: true,
          fields: [
            {
              id: 'service_focus',
              label: 'Counseling Focus',
              type: 'select',
              required: true,
              options: [
                'Individual Counseling',
                'Couples / Marriage Counseling',
                'Premarital Counseling',
                'Family Counseling',
              ],
            },
            {
              id: 'primary_goals',
              label: 'What are your primary goals for counseling?',
              type: 'textarea',
              required: true,
              placeholder: 'Share what you hope to work through together...',
            },
            {
              id: 'previous_counseling',
              label: 'Have you attended counseling before?',
              type: 'select',
              required: false,
              options: ['No, this is my first time', 'Yes, previously'],
            },
            {
              id: 'additional_context',
              label: 'Anything else you want your counselor to know?',
              type: 'textarea',
              required: false,
              placeholder: 'Optional context, schedules, or prayer requests...',
            },
          ],
        },
        {
          slug: 'post-session-feedback',
          title: 'Post-Session Client Feedback',
          description:
            'Thank you for walking with Anchored Love. Your feedback helps us serve individuals, couples, and families even better.',
          isActive: true,
          isSystem: true,
          fields: [
            {
              id: 'experience_rating',
              label: 'How would you rate your session experience? (1-5)',
              type: 'rating',
              required: true,
              options: ['1', '2', '3', '4', '5'],
            },
            {
              id: 'helpful_part',
              label: 'What was most helpful about your session?',
              type: 'textarea',
              required: true,
              placeholder: 'Share your thoughts...',
            },
            {
              id: 'testimonial_permission',
              label: 'May we share an anonymized quote on our website?',
              type: 'select',
              required: false,
              options: ['Yes, anonymized', 'No, keep private'],
            },
          ],
        },
      ]);
      this.logger.log('Seeded default Anchored Love intake & feedback forms');
    } catch (err) {
      this.logger.warn('Could not seed default forms', err);
    }
  }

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
          activities: {
            type: 'note',
            subject: `New Inquiry: ${createLeadDto.service || 'General'}`,
            description: createLeadDto.message || 'Submitted contact form',
            author: 'Website',
            createdAt: new Date(),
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
      sessionStatus: 'scheduled' as const,
      transferNote: createClientDto.transferNote?.trim() || undefined,
      ...(paymentStatus === 'approved' ? { paymentApprovedAt: new Date() } : {}),
      amountPaid: verifiedAmountNgn,
    };

    // Remove any matching 'no_payment' intent for this service so we don't keep duplicates
    await this.contactModel.updateOne(
      { email: normalizedEmail },
      {
        $pull: {
          bookings: {
            service: createClientDto.service,
            paymentStatus: 'no_payment',
          },
        },
      },
    );

    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name: createClientDto.name,
          phone: createClientDto.phone,
          location: createClientDto.location,
          status: 'client',
          pipelineStage:
            paymentStatus === 'approved'
              ? 'active_client'
              : 'consultation_booked',
        },
        $push: {
          bookings: booking,
          activities: {
            type: 'booking',
            subject: `Booked ${createClientDto.service}`,
            description: `₦${verifiedAmountNgn.toLocaleString()} via ${paymentMethod} (${paymentStatus})`,
            author: 'Website',
            createdAt: new Date(),
          },
        },
      },
      { new: true, upsert: true },
    );

    void this.emailService
      .sendBookingEmails(
        {
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          location: contact.location,
        },
        booking,
      )
      .catch((err) => this.logger.error('Background booking email failed', err));

    return contact;
  }

  async recordBookingIntent(dto: CreateBookingIntentDto): Promise<Contact> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const exchangeRate = await this.settingsService.getUsdToNgnRate();
    const expectedAmountKobo = getExpectedAmountKobo(dto.service, exchangeRate);
    const amountNgn =
      expectedAmountKobo !== null ? expectedAmountKobo / 100 : 0;

    // Avoid duplicate no_payment intent for the same service on the same contact
    await this.contactModel.updateOne(
      { email: normalizedEmail },
      {
        $pull: {
          bookings: {
            service: dto.service,
            paymentStatus: 'no_payment',
          },
        },
      },
    );

    const intentBooking = {
      service: dto.service,
      sessionType: dto.sessionType || 'Online (Zoom/Google Meet)',
      preferredDate: dto.preferredDate,
      preferredTime: dto.preferredTime,
      needs: dto.needs,
      paystackReference: `INTENT-${Date.now().toString(36).toUpperCase()}`,
      paymentMethod: 'bank_transfer' as const,
      paymentStatus: 'no_payment' as const,
      sessionStatus: 'scheduled' as const,
      amountPaid: amountNgn,
      createdAt: new Date(),
    };

    return this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name: dto.name.trim(),
          ...(dto.phone ? { phone: dto.phone.trim() } : {}),
          ...(dto.location ? { location: dto.location.trim() } : {}),
        },
        $setOnInsert: {
          status: 'lead',
          pipelineStage: 'new_inquiry',
        },
        $push: {
          bookings: intentBooking,
          activities: {
            type: 'booking',
            subject: `Started booking (No payment yet): ${dto.service}`,
            description: `Expected ₦${amountNgn.toLocaleString()} · Follow up if checkout is not completed`,
            author: 'Website',
            createdAt: new Date(),
          },
        },
      },
      { new: true, upsert: true },
    );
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

  async getAllContacts(): Promise<Contact[]> {
    return this.contactModel.find().sort({ updatedAt: -1 }).exec();
  }

  async getContactById(id: string): Promise<Contact> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const contact = await this.contactModel.findById(id).exec();
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    return contact;
  }

  async updateContact(
    id: string,
    dto: UpdateContactDto,
    author = 'Admin',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }

    const updateFields: Record<string, any> = {};
    if (dto.name !== undefined) updateFields.name = dto.name.trim();
    if (dto.email !== undefined)
      updateFields.email = dto.email.trim().toLowerCase();
    if (dto.phone !== undefined) updateFields.phone = dto.phone.trim();
    if (dto.location !== undefined) updateFields.location = dto.location.trim();
    if (dto.status !== undefined) updateFields.status = dto.status;
    if (dto.isSubscriber !== undefined)
      updateFields.isSubscriber = dto.isSubscriber;
    if (dto.pipelineStage !== undefined) {
      updateFields.pipelineStage = dto.pipelineStage;
      if (
        dto.status === undefined &&
        (dto.pipelineStage === 'active_client' ||
          dto.pipelineStage === 'completed')
      ) {
        updateFields.status = 'client';
      }
    }
    if (dto.tags !== undefined) {
      updateFields.tags = Array.from(
        new Set(dto.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
      );
    }

    const updated = await this.contactModel
      .findByIdAndUpdate(
        id,
        {
          $set: updateFields,
          $push: {
            activities: {
              type: 'status_change',
              subject: 'Contact details updated',
              description: Object.keys(updateFields).join(', '),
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

  async deleteContact(id: string): Promise<{ deleted: boolean }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const res = await this.contactModel.findByIdAndDelete(id).exec();
    if (!res) {
      throw new NotFoundException('Contact not found');
    }
    return { deleted: true };
  }

  async updateContactStatus(
    id: string,
    status: 'lead' | 'client',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const updated = await this.contactModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status,
            pipelineStage:
              status === 'client' ? 'active_client' : 'new_inquiry',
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

  async importContacts(dto: ImportContactsDto, author = 'Admin') {
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const tag = dto.tag?.trim().toLowerCase();

    for (const row of dto.contacts) {
      const email = row.email?.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        skipped++;
        continue;
      }

      const existing = await this.contactModel.findOne({ email }).exec();
      if (existing) {
        if (row.name && !existing.name) existing.name = row.name.trim();
        if (row.phone && !existing.phone) existing.phone = row.phone.trim();
        if (row.location && !existing.location)
          existing.location = row.location.trim();
        if (dto.markAsSubscriber) existing.isSubscriber = true;
        if (tag && !existing.tags.includes(tag)) {
          existing.tags.push(tag);
        }
        await existing.save();
        updated++;
      } else {
        await this.contactModel.create({
          email,
          name: row.name?.trim() || '',
          phone: row.phone?.trim() || '',
          location: row.location?.trim() || '',
          status: row.status || 'lead',
          pipelineStage:
            row.status === 'client' ? 'active_client' : 'new_inquiry',
          isSubscriber: Boolean(dto.markAsSubscriber),
          tags: tag ? [tag] : [],
          activities: [
            {
              type: 'note',
              subject: 'Imported via CSV',
              description: tag ? `Tagged with "${tag}"` : 'Bulk CSV import',
              author,
              createdAt: new Date(),
            },
          ],
        });
        added++;
      }
    }

    return { added, updated, skipped };
  }

  async sendEmailToContact(dto: SendEmailDto, author = 'Admin') {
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
            activities: {
              type: 'email',
              subject: `Email sent: ${dto.subject}`,
              description: dto.message.slice(0, 240),
              author,
              createdAt: new Date(),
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
      contact.pipelineStage = 'active_client';
    }
    contact.activities.push({
      type: 'booking',
      subject: `Payment ${paymentStatus}: ${booking.service || 'Session'}`,
      description: `Ref: ${reference}`,
      author: 'Admin',
      createdAt: new Date(),
    });
    await contact.save();

    if (paymentStatus === 'approved' && !wasApproved) {
      // Fire-and-forget so approval responds immediately without blocking on SMTP
      void this.emailService
        .sendPaymentApprovedEmail(
          { name: contact.name, email: contact.email },
          booking,
        )
        .catch((err) =>
          this.logger.error('Background payment approval email failed', err),
        );
    }

    return contact;
  }

  async refundBooking(
    contactId: string,
    dto: RefundBookingDto,
    author = 'Admin',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(contactId)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const contact = await this.contactModel.findById(contactId).exec();
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    const booking = contact.bookings.find(
      (b) => b.paystackReference === dto.reference,
    );
    if (!booking) {
      throw new NotFoundException('Booking not found for this reference');
    }
    if (booking.paymentStatus === 'refunded') {
      throw new BadRequestException('This booking has already been refunded.');
    }

    const refundAmount =
      dto.amount && dto.amount > 0 ? dto.amount : booking.amountPaid || 0;
    const reason = dto.reason?.trim() || 'Refund processed by administrator';

    // If paid via Paystack and secret key is configured, attempt Paystack refund
    if (
      booking.paymentMethod === 'paystack' &&
      booking.paystackReference &&
      !booking.paystackReference.startsWith('INTENT-') &&
      !booking.paystackReference.startsWith('BT-')
    ) {
      const secretKey = await this.settingsService.getPaystackSecretKey();
      if (secretKey) {
        try {
          await axios.post(
            'https://api.paystack.co/refund',
            {
              transaction: booking.paystackReference,
              amount: Math.round(refundAmount * 100),
              merchant_note: reason,
            },
            { headers: { Authorization: `Bearer ${secretKey}` } },
          );
        } catch (err) {
          this.logger.warn(
            `Paystack refund API note for ${booking.paystackReference}: recording local refund status`,
            err instanceof Error ? err.message : err,
          );
        }
      }
    }

    booking.paymentStatus = 'refunded';
    booking.sessionStatus = 'canceled';
    booking.refundedAt = new Date();
    booking.refundAmount = refundAmount;
    booking.refundReason = reason;

    contact.activities.push({
      type: 'booking',
      subject: `Refund issued: ₦${refundAmount.toLocaleString()} (${booking.service || 'Session'})`,
      description: `Ref: ${dto.reference} · Reason: ${reason}`,
      author,
      createdAt: new Date(),
    });

    await contact.save();

    void this.emailService
      .sendDirectEmail({
        to: contact.email,
        recipientName: contact.name,
        subject: `Refund Confirmation — Anchored Love`,
        message: `Hello ${contact.name || 'Friend'},\n\nA refund of ₦${refundAmount.toLocaleString()} has been processed for your ${booking.service || 'counseling'} booking (Reference: ${dto.reference}).\n\nReason: ${reason}\n\nPlease allow 1–5 business days depending on your bank or payment provider.\n\nWarm regards,\nAnchored Love`,
      })
      .catch((err) => this.logger.error('Background refund email failed', err));

    return contact;
  }

  async deleteBooking(contactId: string, reference: string): Promise<Contact> {
    if (!Types.ObjectId.isValid(contactId)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const updated = await this.contactModel
      .findByIdAndUpdate(
        contactId,
        { $pull: { bookings: { paystackReference: reference } } },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Contact not found');
    return updated;
  }

  async deleteContactSubitem(
    contactId: string,
    field: 'inquiries' | 'clinicalNotes' | 'activities' | 'emailLogs',
    index: number,
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(contactId)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const contact = await this.contactModel.findById(contactId).exec();
    if (!contact) throw new NotFoundException('Contact not found');
    const list = contact[field] as any[];
    if (!Array.isArray(list) || index < 0 || index >= list.length) {
      throw new NotFoundException('Record not found at index');
    }
    list.splice(index, 1);
    await contact.save();
    return contact;
  }

  async deleteCampaign(id: string): Promise<{ deleted: boolean }> {
    if (!this.campaignModel) {
      throw new InternalServerErrorException('Campaigns storage not ready');
    }
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid campaign ID');
    }
    const res = await this.campaignModel.findByIdAndDelete(id).exec();
    if (!res) throw new NotFoundException('Campaign not found');
    return { deleted: true };
  }

  async deleteFormSubmission(
    submissionId: string,
  ): Promise<{ deleted: boolean }> {
    if (!this.formSubmissionModel) {
      throw new InternalServerErrorException('Forms storage not ready');
    }
    if (!Types.ObjectId.isValid(submissionId)) {
      throw new BadRequestException('Invalid submission ID');
    }
    const res = await this.formSubmissionModel
      .findByIdAndDelete(submissionId)
      .exec();
    if (!res) throw new NotFoundException('Submission not found');
    return { deleted: true };
  }

  async updateBookingSession(
    contactId: string,
    dto: UpdateBookingSessionDto,
    author = 'Admin',
  ): Promise<Contact> {
    if (!Types.ObjectId.isValid(contactId)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const contact = await this.contactModel.findById(contactId).exec();
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    const booking = contact.bookings.find(
      (b) => b.paystackReference === dto.reference,
    );
    if (!booking) {
      throw new NotFoundException('Booking not found for this reference');
    }

    if (dto.sessionStatus !== undefined)
      booking.sessionStatus = dto.sessionStatus;
    if (dto.preferredDate !== undefined)
      booking.preferredDate = dto.preferredDate;
    if (dto.preferredTime !== undefined)
      booking.preferredTime = dto.preferredTime;
    if (dto.meetingLink !== undefined)
      booking.meetingLink = dto.meetingLink.trim();

    if (dto.sessionStatus === 'completed') {
      contact.pipelineStage = 'completed';
    }

    contact.activities.push({
      type: 'meeting',
      subject: `Session updated (${booking.sessionStatus || 'scheduled'})`,
      description: `${booking.service} · ${booking.preferredDate || 'No date'} ${booking.preferredTime || ''}${booking.meetingLink ? ` · Link saved` : ''}`,
      author,
      createdAt: new Date(),
    });

    await contact.save();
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

  async addActivity(id: string, dto: AddActivityDto, author = 'Admin') {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid contact ID');
    }
    const updated = await this.contactModel
      .findByIdAndUpdate(
        id,
        {
          $push: {
            activities: {
              type: dto.type,
              subject: dto.subject.trim(),
              description: dto.description?.trim() || '',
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

  async getGlobalActivities(limit = 60) {
    const contacts = await this.contactModel
      .find({ 'activities.0': { $exists: true } })
      .select('name email status activities')
      .exec();

    const feed: {
      id: string;
      contactId: string;
      activityIndex: number;
      contactName: string;
      contactEmail: string;
      type: string;
      subject: string;
      description?: string;
      author: string;
      createdAt: Date;
    }[] = [];

    for (const c of contacts) {
      (c.activities || []).forEach((act, idx) => {
        feed.push({
          id: `${c._id}-${idx}-${new Date(act.createdAt || 0).getTime()}`,
          contactId: String(c._id),
          activityIndex: idx,
          contactName: c.name || c.email,
          contactEmail: c.email,
          type: act.type,
          subject: act.subject,
          description: act.description,
          author: act.author || 'Admin',
          createdAt: act.createdAt || new Date(),
        });
      });
    }

    return feed
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, limit);
  }

  async getCampaigns() {
    if (!this.campaignModel) return [];
    return this.campaignModel.find().sort({ sentAt: -1 }).exec();
  }

  async sendCampaign(dto: SendCampaignDto, author = 'Admin') {
    if (!this.campaignModel) {
      throw new InternalServerErrorException('Campaigns storage not ready');
    }

    const filter: Record<string, any> = {};
    if (dto.audienceType === 'subscribers') {
      filter.isSubscriber = true;
    } else if (dto.audienceType === 'clients') {
      filter.status = 'client';
    } else if (dto.audienceType === 'leads') {
      filter.status = 'lead';
    } else if (dto.audienceType === 'tag') {
      if (!dto.audienceTag?.trim()) {
        throw new BadRequestException('Please provide a tag to target.');
      }
      filter.tags = dto.audienceTag.trim().toLowerCase();
    }

    const recipients = await this.contactModel.find(filter).exec();
    if (recipients.length === 0) {
      throw new BadRequestException(
        'No contacts matched the selected audience.',
      );
    }

    let sentCount = 0;
    let failedCount = 0;

    for (const recipient of recipients) {
      try {
        const personalizedMessage = dto.message.replace(
          /\{\{name\}\}/gi,
          recipient.name || 'Friend',
        );
        const { id } = await this.emailService.sendDirectEmail({
          to: recipient.email,
          recipientName: recipient.name,
          subject: dto.subject,
          message: personalizedMessage,
        });
        sentCount++;

        await this.contactModel.findByIdAndUpdate(recipient._id, {
          $push: {
            emailLogs: {
              subject: dto.subject,
              message: personalizedMessage,
              resendId: id ?? undefined,
              sentAt: new Date(),
            },
          },
        });
      } catch (err) {
        failedCount++;
        this.logger.warn(
          `Campaign send failed for ${recipient.email}`,
          err instanceof Error ? err.message : err,
        );
      }
    }

    const status =
      failedCount === 0 ? 'sent' : sentCount > 0 ? 'partial' : 'failed';

    const campaign = await this.campaignModel.create({
      subject: dto.subject.trim(),
      message: dto.message.trim(),
      audienceType: dto.audienceType,
      audienceTag: dto.audienceTag?.trim().toLowerCase() || undefined,
      recipientCount: recipients.length,
      sentCount,
      failedCount,
      status,
      createdBy: author,
      sentAt: new Date(),
    });

    return campaign;
  }

  async sendUpcomingSessionReminders(author = 'Admin') {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const targetDates = new Set([fmt(today), fmt(tomorrow)]);

    const clients = await this.contactModel
      .find({ status: 'client', 'bookings.0': { $exists: true } })
      .exec();

    let sent = 0;
    let skipped = 0;

    for (const c of clients) {
      let modified = false;
      for (const b of c.bookings || []) {
        const isEligible =
          (!b.paymentStatus || b.paymentStatus === 'approved') &&
          (!b.sessionStatus || b.sessionStatus === 'scheduled') &&
          b.preferredDate &&
          targetDates.has(b.preferredDate) &&
          !b.reminderSentAt;

        if (!isEligible) continue;

        try {
          const msg = `This is a warm reminder of your upcoming ${b.service || 'counseling'} session scheduled for ${b.preferredDate}${b.preferredTime ? ` at ${b.preferredTime}` : ''} (${b.sessionType || 'Online'}).${b.meetingLink ? `\n\nMeeting Link: ${b.meetingLink}` : ''}\n\nWe look forward to seeing you.`;
          await this.emailService.sendDirectEmail({
            to: c.email,
            recipientName: c.name,
            subject: `Reminder: Your Upcoming Counseling Session (${b.preferredDate}) — Anchored Love`,
            message: msg,
          });
          b.reminderSentAt = new Date();
          c.activities.push({
            type: 'email',
            subject: `Session reminder sent (${b.preferredDate})`,
            description: b.service,
            author,
            createdAt: new Date(),
          });
          modified = true;
          sent++;
        } catch {
          skipped++;
        }
      }
      if (modified) {
        await c.save();
      }
    }

    return { sent, skipped, targetDates: Array.from(targetDates) };
  }

  // ── Forms & Submissions ──────────────────────────────────────────────

  async getForms() {
    if (!this.intakeFormModel) return [];
    const forms = await this.intakeFormModel
      .find()
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    const counts = this.formSubmissionModel
      ? await this.formSubmissionModel
          .aggregate([{ $group: { _id: '$formId', count: { $sum: 1 } } }])
          .exec()
      : [];
    const countMap = new Map<string, number>(
      counts.map((c: any) => [String(c._id), c.count]),
    );
    return forms.map((f: any) => ({
      ...f,
      submissionCount: countMap.get(String(f._id)) || 0,
    }));
  }

  async createForm(dto: UpsertFormDto) {
    if (!this.intakeFormModel) {
      throw new InternalServerErrorException('Forms storage not ready');
    }
    const slug = dto.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const existing = await this.intakeFormModel.findOne({ slug }).exec();
    if (existing) {
      throw new ConflictException(`A form with slug "${slug}" already exists.`);
    }
    return this.intakeFormModel.create({
      slug,
      title: dto.title.trim(),
      description: dto.description?.trim() || '',
      isActive: dto.isActive ?? true,
      fields: dto.fields,
    });
  }

  async updateForm(id: string, dto: UpsertFormDto) {
    if (!this.intakeFormModel) {
      throw new InternalServerErrorException('Forms storage not ready');
    }
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid form ID');
    }
    const slug = dto.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const updated = await this.intakeFormModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            slug,
            title: dto.title.trim(),
            description: dto.description?.trim() || '',
            isActive: dto.isActive ?? true,
            fields: dto.fields,
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Form not found');
    return updated;
  }

  async deleteForm(id: string) {
    if (!this.intakeFormModel) {
      throw new InternalServerErrorException('Forms storage not ready');
    }
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid form ID');
    }
    const form = await this.intakeFormModel.findById(id).exec();
    if (!form) throw new NotFoundException('Form not found');
    await this.intakeFormModel.findByIdAndDelete(id).exec();
    if (this.formSubmissionModel) {
      await this.formSubmissionModel.deleteMany({ formId: id }).exec();
    }
    return { deleted: true };
  }

  async getFormSubmissions(formId?: string) {
    if (!this.formSubmissionModel) return [];
    const filter = formId ? { formId } : {};
    return this.formSubmissionModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();
  }

  async getPublicFormBySlug(slug: string) {
    if (!this.intakeFormModel) {
      throw new NotFoundException('Form not found');
    }
    const form = await this.intakeFormModel
      .findOne({ slug: slug.trim().toLowerCase(), isActive: true })
      .exec();
    if (!form) {
      throw new NotFoundException('Form not found or no longer active');
    }
    return form;
  }

  async submitPublicForm(slug: string, dto: SubmitFormDto) {
    if (!this.intakeFormModel || !this.formSubmissionModel) {
      throw new InternalServerErrorException('Forms storage not ready');
    }
    const form = await this.getPublicFormBySlug(slug);
    const email = dto.respondentEmail?.trim().toLowerCase();

    const submission = await this.formSubmissionModel.create({
      formId: String(form._id),
      formSlug: form.slug,
      formTitle: form.title,
      respondentName: dto.respondentName?.trim() || undefined,
      respondentEmail: email || undefined,
      answers: dto.answers || {},
    });

    if (email) {
      await this.contactModel.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            status: 'lead',
            pipelineStage: 'new_inquiry',
          },
          ...(dto.respondentName ? { $set: { name: dto.respondentName } } : {}),
          $push: {
            activities: {
              type: 'form',
              subject: `Submitted form: ${form.title}`,
              description: Object.entries(dto.answers || {})
                .slice(0, 3)
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · '),
              author: 'Client',
              createdAt: new Date(),
            },
          },
        },
        { upsert: true },
      );
    }

    return submission;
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
      sessionStatus: 'scheduled' as const,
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
          pipelineStage: 'active_client',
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
    const setFields: Record<string, any> = { isSubscriber: true };
    if (createSubscriberDto.name?.trim()) {
      setFields.name = createSubscriberDto.name.trim();
    }
    if (createSubscriberDto.phone?.trim()) {
      setFields.phone = createSubscriberDto.phone.trim();
    }

    const contact = await this.contactModel.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: setFields,
        $setOnInsert: {
          status: 'lead',
          pipelineStage: 'new_inquiry',
        },
        $addToSet: {
          tags: createSubscriberDto.source === 'popup' ? 'popup-lead' : 'newsletter',
        },
        $push: {
          activities: {
            type: 'note',
            subject:
              createSubscriberDto.source === 'popup'
                ? 'Subscribed via Lead Pop-up'
                : 'Subscribed to Newsletter',
            description: createSubscriberDto.phone
              ? `Phone: ${createSubscriberDto.phone}`
              : 'Joined mailing list',
            author: 'Website',
            createdAt: new Date(),
          },
        },
      },
      { new: true, upsert: true },
    );

    void this.emailService
      .sendNewsletterEmails(contact.email)
      .catch((err) => this.logger.error('Background newsletter email failed', err));

    return contact;
  }
}
