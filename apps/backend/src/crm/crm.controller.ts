import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  Query,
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
import { AdminGuard } from '../auth/admin.guard.js';

@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  // ── Public Endpoints ─────────────────────────────────────────────────

  @Post('leads')
  async createLead(@Body() createLeadDto: CreateLeadDto) {
    return this.crmService.createLead(createLeadDto);
  }

  @Post('clients')
  async createClient(@Body() createClientDto: CreateClientDto) {
    return this.crmService.createClient(createClientDto);
  }

  @Post('bookings/intent')
  async recordBookingIntent(@Body() dto: CreateBookingIntentDto) {
    return this.crmService.recordBookingIntent(dto);
  }

  @Post('subscribe')
  async subscribe(@Body() createSubscriberDto: CreateSubscriberDto) {
    return this.crmService.subscribe(createSubscriberDto);
  }

  @Get('forms/public/:slug')
  async getPublicForm(@Param('slug') slug: string) {
    return this.crmService.getPublicFormBySlug(slug);
  }

  @Post('forms/public/:slug/submit')
  async submitPublicForm(
    @Param('slug') slug: string,
    @Body() dto: SubmitFormDto,
  ) {
    return this.crmService.submitPublicForm(slug, dto);
  }

  // ── Admin Contact Endpoints ──────────────────────────────────────────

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
  @Get('contacts')
  async getAllContacts() {
    return this.crmService.getAllContacts();
  }

  @UseGuards(AdminGuard)
  @Get('contacts/:id')
  async getContactById(@Param('id') id: string) {
    return this.crmService.getContactById(id);
  }

  @UseGuards(AdminGuard)
  @Patch('contacts/:id')
  async updateContact(
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
    @Req() req: any,
  ) {
    return this.crmService.updateContact(
      id,
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id')
  async deleteContact(@Param('id') id: string) {
    return this.crmService.deleteContact(id);
  }

  @UseGuards(AdminGuard)
  @Post('contacts/import')
  async importContacts(@Body() dto: ImportContactsDto, @Req() req: any) {
    return this.crmService.importContacts(
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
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
  @Post('contacts/:id/bookings/refund')
  async refundBooking(
    @Param('id') id: string,
    @Body() dto: RefundBookingDto,
    @Req() req: any,
  ) {
    return this.crmService.refundBooking(
      id,
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id/bookings/:reference')
  async deleteBooking(
    @Param('id') id: string,
    @Param('reference') reference: string,
  ) {
    return this.crmService.deleteBooking(id, decodeURIComponent(reference));
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id/inquiries/:index')
  async deleteInquiry(@Param('id') id: string, @Param('index') index: string) {
    return this.crmService.deleteContactSubitem(id, 'inquiries', Number(index));
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id/notes/:index')
  async deleteClinicalNote(
    @Param('id') id: string,
    @Param('index') index: string,
  ) {
    return this.crmService.deleteContactSubitem(
      id,
      'clinicalNotes',
      Number(index),
    );
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id/activities/:index')
  async deleteActivity(
    @Param('id') id: string,
    @Param('index') index: string,
  ) {
    return this.crmService.deleteContactSubitem(
      id,
      'activities',
      Number(index),
    );
  }

  @UseGuards(AdminGuard)
  @Delete('contacts/:id/emails/:index')
  async deleteEmailLog(@Param('id') id: string, @Param('index') index: string) {
    return this.crmService.deleteContactSubitem(id, 'emailLogs', Number(index));
  }

  @UseGuards(AdminGuard)
  @Patch('contacts/:id/bookings/session')
  async updateBookingSession(
    @Param('id') id: string,
    @Body() dto: UpdateBookingSessionDto,
    @Req() req: any,
  ) {
    return this.crmService.updateBookingSession(
      id,
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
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
  @Post('contacts/:id/activities')
  async addActivity(
    @Param('id') id: string,
    @Body() dto: AddActivityDto,
    @Req() req: any,
  ) {
    return this.crmService.addActivity(
      id,
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Get('activities')
  async getGlobalActivities(@Query('limit') limit?: string) {
    return this.crmService.getGlobalActivities(limit ? Number(limit) : 60);
  }

  // ── Email, Campaigns & Reminders ─────────────────────────────────────

  @UseGuards(AdminGuard)
  @Post('email')
  async sendEmail(@Body() dto: SendEmailDto, @Req() req: any) {
    return this.crmService.sendEmailToContact(
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Get('campaigns')
  async getCampaigns() {
    return this.crmService.getCampaigns();
  }

  @UseGuards(AdminGuard)
  @Post('campaigns/send')
  async sendCampaign(@Body() dto: SendCampaignDto, @Req() req: any) {
    return this.crmService.sendCampaign(
      dto,
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  @UseGuards(AdminGuard)
  @Delete('campaigns/:id')
  async deleteCampaign(@Param('id') id: string) {
    return this.crmService.deleteCampaign(id);
  }

  @UseGuards(AdminGuard)
  @Post('reminders/send')
  async sendReminders(@Req() req: any) {
    return this.crmService.sendUpcomingSessionReminders(
      req.adminUser?.name || req.adminUser?.email || 'Admin',
    );
  }

  // ── Forms Management ─────────────────────────────────────────────────

  @UseGuards(AdminGuard)
  @Get('forms')
  async getForms() {
    return this.crmService.getForms();
  }

  @UseGuards(AdminGuard)
  @Post('forms')
  async createForm(@Body() dto: UpsertFormDto) {
    return this.crmService.createForm(dto);
  }

  @UseGuards(AdminGuard)
  @Patch('forms/:id')
  async updateForm(@Param('id') id: string, @Body() dto: UpsertFormDto) {
    return this.crmService.updateForm(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete('forms/:id')
  async deleteForm(@Param('id') id: string) {
    return this.crmService.deleteForm(id);
  }

  @UseGuards(AdminGuard)
  @Get('forms/:id/submissions')
  async getFormSubmissions(@Param('id') id: string) {
    return this.crmService.getFormSubmissions(id);
  }

  @UseGuards(AdminGuard)
  @Delete('forms/submissions/:submissionId')
  async deleteFormSubmission(@Param('submissionId') submissionId: string) {
    return this.crmService.deleteFormSubmission(submissionId);
  }
}
