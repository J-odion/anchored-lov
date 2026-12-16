import {
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SettingsService } from '../settings/settings.service.js';
import { CrmService } from '../crm/crm.service.js';
import { ProjectsService } from '../projects/projects.service.js';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly settingsService: SettingsService,
    private readonly crmService: CrmService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Post('paystack')
  @HttpCode(200)
  async handlePaystackWebhook(
    @Req() req: any,
    @Headers('x-paystack-signature') signature?: string,
  ) {
    const secretKey = await this.settingsService.getPaystackSecretKey();
    if (!secretKey) {
      this.logger.warn(
        'Received Paystack webhook, but no secret key is configured.',
      );
      throw new UnauthorizedException('Webhook secret is not configured');
    }

    const rawBody: Buffer | string =
      req.rawBody ?? JSON.stringify(req.body ?? {});
    const expectedSig = createHmac('sha512', secretKey)
      .update(rawBody)
      .digest('hex');

    if (
      !signature ||
      signature.length !== expectedSig.length ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))
    ) {
      throw new UnauthorizedException('Invalid Paystack webhook signature');
    }

    const event = req.body;
    if (event?.event !== 'charge.success' || !event?.data) {
      return { received: true, ignored: true };
    }

    const tx = event.data;
    const reference = String(tx.reference || '').trim();
    const amountNgn = typeof tx.amount === 'number' ? tx.amount / 100 : 0;
    const customerEmail = tx.customer?.email || '';
    const meta = tx.metadata || {};

    if (!reference || amountNgn <= 0) {
      return { received: true, ignored: true };
    }

    if (meta.flow === 'cause_donation' && meta.projectId) {
      const result =
        await this.projectsService.recordVerifiedDonationFromWebhook({
          projectId: String(meta.projectId),
          donorName: String(meta.donorName || 'Supporter'),
          donorEmail: customerEmail || meta.donorEmail,
          amount: amountNgn,
          paystackReference: reference,
          note: meta.note ? String(meta.note) : undefined,
          anonymous: Boolean(meta.anonymous),
        });
      return { received: true, flow: 'cause_donation', ...result };
    }

    if (meta.flow === 'booking' && meta.service && customerEmail) {
      const result = await this.crmService.recordVerifiedBookingFromWebhook({
        email: customerEmail,
        name: String(meta.clientName || 'Client'),
        phone: meta.phone ? String(meta.phone) : undefined,
        location: meta.location ? String(meta.location) : undefined,
        service: String(meta.service),
        sessionType: meta.sessionType ? String(meta.sessionType) : undefined,
        preferredDate: meta.preferredDate
          ? String(meta.preferredDate)
          : undefined,
        preferredTime: meta.preferredTime
          ? String(meta.preferredTime)
          : undefined,
        needs: meta.needs ? String(meta.needs) : undefined,
        paystackReference: reference,
        amountPaid: amountNgn,
      });
      return { received: true, flow: 'booking', ...result };
    }

    return { received: true, unhandledMetadata: true };
  }
}
