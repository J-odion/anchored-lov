import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CrmService } from './crm.service.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { CreateSubscriberDto } from './dto/create-subscriber.dto.js';
import { SendEmailDto } from './dto/send-email.dto.js';
import { UpdateContactStatusDto } from './dto/update-contact-status.dto.js';
import { UpdateBookingPaymentStatusDto } from './dto/update-booking-payment-status.dto.js';
import { AddClinicalNoteDto } from './dto/add-clinical-note.dto.js';
import { AdminGuard } from '../auth/admin.guard.js';

@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Post('leads')
  async createLead(@Body() createLeadDto: CreateLeadDto) {
    return this.crmService.createLead(createLeadDto);
  }

  @Post('clients')
  async createClient(@Body() createClientDto: CreateClientDto) {
    return this.crmService.createClient(createClientDto);
  }

  @Post('subscribe')
  async subscribe(@Body() createSubscriberDto: CreateSubscriberDto) {
    return this.crmService.subscribe(createSubscriberDto);
  }

  @UseGuards(AdminGuard)
  @Get('leads')
  async getLeads() {
    return this.crmService.getLeads();
  }

  @UseGuards(AdminGuard)
  @Get('clients')
  async getClients() {
    return this.crmService.getClients();
  }

  @UseGuards(AdminGuard)
  @Get('subscribers')
  async getSubscribers() {
    return this.crmService.getSubscribers();
  }

  @UseGuards(AdminGuard)
  @Patch('contacts/:id/status')
  async updateContactStatus(
    @Param('id') id: string,
    @Body() dto: UpdateContactStatusDto,
  ) {
    return this.crmService.updateContactStatus(id, dto.status);
  }

  @UseGuards(AdminGuard)
  @Patch('contacts/:id/bookings/payment-status')
  async updateBookingPaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBookingPaymentStatusDto,
  ) {
    return this.crmService.updateBookingPaymentStatus(
      id,
      dto.reference,
      dto.paymentStatus,
    );
  }

  @UseGuards(AdminGuard)
  @Post('contacts/:id/notes')
  async addClinicalNote(
    @Param('id') id: string,
    @Body() dto: AddClinicalNoteDto,
    @Req() req: any,
  ) {
    return this.crmService.addClinicalNote(
      id,
      dto.content,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Post('email')
  async sendEmail(@Body() dto: SendEmailDto) {
    return this.crmService.sendEmailToContact(dto);
  }
}
