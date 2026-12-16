import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import nodemailer, { type Transporter } from 'nodemailer';

export function escapeHtml(value: string | undefined | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultilineHtml(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '<br/>');
}

@Injectable()
export class EmailService {
  private readonly transporter: Transporter | null;
  private readonly resend: Resend | null;
  private readonly logger = new Logger(EmailService.name);
  private readonly fromAddress: string;
  private readonly newsletterFromAddress: string;
  private readonly adminEmail: string;

  constructor(private readonly configService: ConfigService) {
    const smtpHost = this.configService.get<string>('SMTP_HOST')?.trim();
    const smtpPort =
      Number(this.configService.get<string>('SMTP_PORT')) || 587;
    const smtpSecure =
      this.configService.get<string>('SMTP_SECURE')?.toLowerCase() === 'true';
    const smtpUser = this.configService.get<string>('SMTP_USER')?.trim();
    const smtpPass =
      this.configService.get<string>('SMTP_PASSWORD')?.trim() ||
      this.configService.get<string>('SMTP_PASS')?.trim();

    if (smtpHost && smtpUser && smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      this.logger.log(
        `Email transport initialized via SMTP (${smtpHost}:${smtpPort}) as ${smtpUser}`,
      );
    } else {
      this.transporter = null;
    }

    const resendEnabled =
      this.configService.get<string>('EMAIL_ENABLED') === 'true';
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');
    this.resend =
      !this.transporter && resendEnabled && resendApiKey
        ? new Resend(resendApiKey)
        : null;

    this.fromAddress =
      this.configService.get<string>('EMAIL_FROM')?.trim() ||
      this.configService.get<string>('RESEND_FROM_EMAIL')?.trim() ||
      (smtpUser
        ? `Anchored Love <${smtpUser}>`
        : 'Anchored Love <onboarding@anchoredlovecounsel.com>');

    this.newsletterFromAddress =
      this.configService.get<string>('RESEND_NEWSLETTER_FROM')?.trim() ||
      this.fromAddress;

    this.adminEmail =
      this.configService.get<string>('ADMIN_EMAIL')?.trim() ||
      'anchoredlovecounsel@gmail.com';
  }

  isConfigured(): boolean {
    return this.transporter !== null || this.resend !== null;
  }

  private wrapTemplate(title: string, bodyHtml: string): string {
    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #faf7f4; padding: 32px 16px; color: #2b1d1f;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #ece3dc;">
          <div style="background-color: #691e2b; color: #faf7f4; padding: 24px 28px;">
            <div style="font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.8;">Anchored Love</div>
            <h1 style="margin: 8px 0 0; font-size: 22px; font-weight: 600;">${escapeHtml(title)}</h1>
          </div>
          <div style="padding: 28px; font-size: 15px; line-height: 1.65; color: #3a2b2d;">
            ${bodyHtml}
          </div>
          <div style="padding: 18px 28px; background: #faf7f4; border-top: 1px solid #ece3dc; font-size: 12px; color: #7b6a6c;">
            Anchored Love · Strengthening Hearts, Restoring Homes
          </div>
        </div>
      </div>
    `;
  }

  private async dispatch(params: {
    from?: string;
    to: string;
    subject: string;
    html: string;
    replyTo?: string;
  }): Promise<{ id: string | null }> {
    const from = params.from || this.fromAddress;

    if (this.transporter) {
      const info = await this.transporter.sendMail({
        from,
        to: params.to,
        subject: params.subject,
        html: params.html,
        ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      });
      return { id: info.messageId ?? null };
    }

    if (this.resend) {
      const result = await this.resend.emails.send({
        from,
        to: params.to,
        subject: params.subject,
        html: params.html,
        ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      });
      if (result.error) {
        throw new Error(result.error.message);
      }
      return { id: result.data?.id ?? null };
    }

    throw new BadRequestException(
      'Email provider is not configured (set SMTP_HOST/SMTP_USER/SMTP_PASSWORD in backend .env).',
    );
  }

  private async sendSafe(params: {
    from?: string;
    to: string;
    subject: string;
    html: string;
    replyTo?: string;
  }): Promise<boolean> {
    if (!this.isConfigured()) {
      this.logger.warn(
        `Email transport not configured; skipping "${params.subject}" to ${params.to}`,
      );
      return false;
    }

    try {
      await this.dispatch(params);
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send email "${params.subject}" to ${params.to}`,
        error,
      );
      return false;
    }
  }

  async sendLeadEmails(contact: {
    name: string;
    email: string;
    phone?: string;
    service?: string;
    message?: string;
  }): Promise<void> {
    const safeName = escapeHtml(contact.name || 'Friend');
    const safeService = escapeHtml(contact.service || 'General Inquiry');
    const safeMessage = formatMultilineHtml(
      contact.message || 'No additional message provided.',
    );

    await Promise.allSettled([
      this.sendSafe({
        to: contact.email,
        subject: 'We have received your message — Anchored Love',
        html: this.wrapTemplate(
          'Thank You for Reaching Out',
          `
            <p>Hi ${safeName},</p>
            <p>Thank you for reaching out to Anchored Love. We have received your inquiry regarding <strong>${safeService}</strong> and will get back to you within 24 hours to schedule your 15-minute consultation.</p>
            <p>Warmly,<br/><strong>The Anchored Love Team</strong></p>
          `,
        ),
      }),
      this.sendSafe({
        to: this.adminEmail,
        replyTo: contact.email,
        subject: `New Lead Inquiry: ${contact.name} (${contact.service || 'General'})`,
        html: this.wrapTemplate(
          'New Lead Inquiry',
          `
            <p>A new inquiry was submitted via the website contact form:</p>
            <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 6px 0; color: #7b6a6c; width: 120px;">Name</td><td style="padding: 6px 0;"><strong>${safeName}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Email</td><td style="padding: 6px 0;">${escapeHtml(contact.email)}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Phone</td><td style="padding: 6px 0;">${escapeHtml(contact.phone || 'Not provided')}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Interest</td><td style="padding: 6px 0;">${safeService}</td></tr>
            </table>
            <div style="background: #faf7f4; padding: 14px 16px; border-radius: 10px; border: 1px solid #ece3dc;">
              <div style="font-size: 12px; text-transform: uppercase; color: #7b6a6c; margin-bottom: 6px;">Message</div>
              <div>${safeMessage}</div>
            </div>
          `,
        ),
      }),
    ]);
  }

  async sendBookingEmails(
    contact: { name: string; email: string; phone?: string; location?: string },
    booking: {
      service: string;
      sessionType?: string;
      preferredDate?: string;
      preferredTime?: string;
      needs?: string;
      paystackReference: string;
      paymentMethod?: string;
      paymentStatus?: string;
      transferNote?: string;
      amountPaid: number;
    },
  ): Promise<void> {
    const safeName = escapeHtml(contact.name);
    const safeService = escapeHtml(booking.service);
    const safeSessionType = escapeHtml(booking.sessionType || 'Online');
    const safeSchedule = escapeHtml(
      booking.preferredDate
        ? `${booking.preferredDate}${booking.preferredTime ? ` at ${booking.preferredTime}` : ''}`
        : 'To be scheduled',
    );
    const safeRef = escapeHtml(booking.paystackReference);
    const formattedAmount = `₦${Number(booking.amountPaid || 0).toLocaleString()}`;
    const isPendingTransfer = booking.paymentStatus === 'pending';

    await Promise.allSettled([
      this.sendSafe({
        to: contact.email,
        subject: isPendingTransfer
          ? 'Booking Received — Verifying Your Bank Transfer — Anchored Love'
          : 'Session Confirmed — Welcome to Anchored Love',
        html: this.wrapTemplate(
          isPendingTransfer
            ? 'Booking & Transfer Notice Received'
            : 'Your Session Is Confirmed',
          `
            <p>Hi ${safeName},</p>
            <p>${
              isPendingTransfer
                ? 'Thank you for booking with Anchored Love. We have received your bank transfer notice and our team will verify and approve your payment shortly.'
                : 'Thank you for booking with Anchored Love. Your payment has been verified and your booking is confirmed.'
            }</p>
            <table style="width:100%; border-collapse: collapse; margin: 16px 0; background: #faf7f4; border-radius: 10px;">
              <tr><td style="padding: 10px 14px; color: #7b6a6c;">Service</td><td style="padding: 10px 14px;"><strong>${safeService}</strong></td></tr>
              <tr><td style="padding: 10px 14px; color: #7b6a6c;">Format</td><td style="padding: 10px 14px;">${safeSessionType}</td></tr>
              <tr><td style="padding: 10px 14px; color: #7b6a6c;">Preferred Schedule</td><td style="padding: 10px 14px;">${safeSchedule}</td></tr>
              <tr><td style="padding: 10px 14px; color: #7b6a6c;">Amount</td><td style="padding: 10px 14px;"><strong>${formattedAmount}</strong></td></tr>
              <tr><td style="padding: 10px 14px; color: #7b6a6c;">Reference</td><td style="padding: 10px 14px; font-family: monospace;">${safeRef}</td></tr>
            </table>
            <p>We will reach out shortly with your welcome package and meeting link.</p>
            <p>Warmly,<br/><strong>The Anchored Love Team</strong></p>
          `,
        ),
      }),
      this.sendSafe({
        to: this.adminEmail,
        replyTo: contact.email,
        subject: isPendingTransfer
          ? `Pending Bank Transfer Booking: ${contact.name} — ${booking.service} (${formattedAmount})`
          : `New Paid Booking: ${contact.name} — ${booking.service} (${formattedAmount})`,
        html: this.wrapTemplate(
          isPendingTransfer
            ? 'Pending Bank Transfer — Action Needed'
            : 'New Paid Client Booking',
          `
            <p>${
              isPendingTransfer
                ? 'A client submitted a bank transfer booking awaiting your verification in the Admin Dashboard:'
                : 'A new counseling session has been booked and paid for:'
            }</p>
            <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 6px 0; color: #7b6a6c; width: 140px;">Client</td><td style="padding: 6px 0;"><strong>${safeName}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Email</td><td style="padding: 6px 0;">${escapeHtml(contact.email)}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Phone / Location</td><td style="padding: 6px 0;">${escapeHtml(contact.phone || '—')} · ${escapeHtml(contact.location || '—')}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Service</td><td style="padding: 6px 0;"><strong>${safeService}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Format</td><td style="padding: 6px 0;">${safeSessionType}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Preferred Schedule</td><td style="padding: 6px 0;">${safeSchedule}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Amount</td><td style="padding: 6px 0;"><strong>${formattedAmount}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Reference</td><td style="padding: 6px 0; font-family: monospace;">${safeRef}</td></tr>
              ${booking.transferNote ? `<tr><td style="padding: 6px 0; color: #7b6a6c;">Transfer Note</td><td style="padding: 6px 0;">${escapeHtml(booking.transferNote)}</td></tr>` : ''}
            </table>
            ${
              booking.needs
                ? `<div style="background: #faf7f4; padding: 14px 16px; border-radius: 10px; border: 1px solid #ece3dc;">
                    <div style="font-size: 12px; text-transform: uppercase; color: #7b6a6c; margin-bottom: 6px;">Client Notes / Needs</div>
                    <div>${formatMultilineHtml(booking.needs)}</div>
                  </div>`
                : ''
            }
          `,
        ),
      }),
    ]);
  }

  async sendPaymentApprovedEmail(
    contact: { name: string; email: string },
    booking: {
      service: string;
      preferredDate?: string;
      preferredTime?: string;
      paystackReference: string;
      amountPaid: number;
    },
  ): Promise<void> {
    const safeName = escapeHtml(contact.name || 'Friend');
    const safeService = escapeHtml(booking.service);
    const formattedAmount = `₦${Number(booking.amountPaid || 0).toLocaleString()}`;
    const safeRef = escapeHtml(booking.paystackReference);

    await this.sendSafe({
      to: contact.email,
      subject: 'Payment Approved — Your Session Is Confirmed — Anchored Love',
      html: this.wrapTemplate(
        'Payment Verified & Session Confirmed',
        `
          <p>Hi ${safeName},</p>
          <p>Great news! Your bank transfer of <strong>${formattedAmount}</strong> for <strong>${safeService}</strong> (Ref: <code>${safeRef}</code>) has been verified and approved.</p>
          <p>Your counseling session is officially confirmed. We will follow up with your welcome package and meeting link shortly.</p>
          <p>Warmly,<br/><strong>The Anchored Love Team</strong></p>
        `,
      ),
    });
  }

  async sendNewsletterEmails(email: string): Promise<void> {
    await Promise.allSettled([
      this.sendSafe({
        from: this.newsletterFromAddress,
        to: email,
        subject: 'Welcome to the Anchored Love Newsletter',
        html: this.wrapTemplate(
          'Welcome to Our Community',
          `
            <p>Hi there,</p>
            <p>Thank you for joining the Anchored Love newsletter. You'll receive faith-based resources for healing, relationship encouragement, and updates directly in your inbox.</p>
            <p>Warmly,<br/><strong>The Anchored Love Team</strong></p>
          `,
        ),
      }),
      this.sendSafe({
        to: this.adminEmail,
        subject: `New Newsletter Subscriber: ${email}`,
        html: this.wrapTemplate(
          'New Newsletter Subscriber',
          `<p><strong>${escapeHtml(email)}</strong> just subscribed to the Anchored Love newsletter.</p>`,
        ),
      }),
    ]);
  }

  async sendDonationEmails(params: {
    projectName: string;
    donorName: string;
    donorEmail?: string;
    amount: number;
    paymentMethod: string;
    paystackReference?: string;
    note?: string;
  }): Promise<void> {
    const safeProject = escapeHtml(params.projectName);
    const safeDonor = escapeHtml(params.donorName);
    const formattedAmount = `₦${Number(params.amount || 0).toLocaleString()}`;
    const safeMethod = escapeHtml(params.paymentMethod.replace('_', ' '));
    const safeRef = params.paystackReference
      ? escapeHtml(params.paystackReference)
      : '—';

    const tasks: Promise<boolean>[] = [
      this.sendSafe({
        to: this.adminEmail,
        ...(params.donorEmail ? { replyTo: params.donorEmail } : {}),
        subject: `New Cause Donation: ${formattedAmount} for ${params.projectName}`,
        html: this.wrapTemplate(
          'New Donation Received',
          `
            <p>A donation was recorded for <strong>${safeProject}</strong>:</p>
            <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 6px 0; color: #7b6a6c; width: 130px;">Donor</td><td style="padding: 6px 0;"><strong>${safeDonor}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Email</td><td style="padding: 6px 0;">${escapeHtml(params.donorEmail || 'Not provided')}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Amount</td><td style="padding: 6px 0;"><strong>${formattedAmount}</strong></td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Method</td><td style="padding: 6px 0; text-transform: capitalize;">${safeMethod}</td></tr>
              <tr><td style="padding: 6px 0; color: #7b6a6c;">Reference</td><td style="padding: 6px 0; font-family: monospace;">${safeRef}</td></tr>
            </table>
            ${
              params.note
                ? `<div style="background: #faf7f4; padding: 12px 14px; border-radius: 10px; border: 1px solid #ece3dc;">${formatMultilineHtml(params.note)}</div>`
                : ''
            }
          `,
        ),
      }),
    ];

    if (params.donorEmail) {
      tasks.push(
        this.sendSafe({
          to: params.donorEmail,
          subject: `Thank you for supporting ${params.projectName} — Anchored Love`,
          html: this.wrapTemplate(
            'Thank You for Your Generosity',
            `
              <p>Hi ${safeDonor},</p>
              <p>Thank you so much for your generous donation of <strong>${formattedAmount}</strong> toward <strong>${safeProject}</strong>.</p>
              <p>Your support directly helps strengthen hearts and restore homes through this initiative.</p>
              ${params.paystackReference ? `<p style="font-size: 13px; color: #7b6a6c;">Reference: <code>${safeRef}</code></p>` : ''}
              <p>With gratitude,<br/><strong>The Anchored Love Team</strong></p>
            `,
          ),
        }),
      );
    }

    await Promise.allSettled(tasks);
  }

  async sendDirectEmail(params: {
    to: string;
    recipientName?: string;
    subject: string;
    message: string;
  }): Promise<{ id: string | null }> {
    if (!this.isConfigured()) {
      throw new BadRequestException(
        'Email service is not configured. Add SMTP_HOST, SMTP_USER, and SMTP_PASSWORD to backend .env.',
      );
    }

    const greeting = params.recipientName
      ? `<p>Hi ${escapeHtml(params.recipientName)},</p>`
      : '';

    try {
      return await this.dispatch({
        to: params.to,
        replyTo: this.adminEmail,
        subject: params.subject,
        html: this.wrapTemplate(
          params.subject,
          `
            ${greeting}
            <div>${formatMultilineHtml(params.message)}</div>
            <p style="margin-top: 24px;">Warmly,<br/><strong>The Anchored Love Team</strong></p>
          `,
        ),
      });
    } catch (error: any) {
      this.logger.error(`Failed to send direct email to ${params.to}`, error);
      throw new BadRequestException(
        `Failed to send email: ${error?.message || 'SMTP delivery error'}`,
      );
    }
  }
}
