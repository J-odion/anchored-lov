import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service.js';
import { UpdatePaymentSettingsDto } from './dto/update-payment-settings.dto.js';
import { AdminGuard } from '../auth/admin.guard.js';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('public')
  getPublicSettings() {
    return this.settingsService.getPublicSettings();
  }

  @UseGuards(AdminGuard)
  @Get('admin')
  getAdminSettings() {
    return this.settingsService.getAdminSettings();
  }

  @UseGuards(AdminGuard)
  @Patch('payment')
  updatePaymentSettings(@Body() dto: UpdatePaymentSettingsDto) {
    return this.settingsService.updatePaymentSettings(dto);
  }

  @UseGuards(AdminGuard)
  @Post('payment/test')
  testPaystackConnection() {
    return this.settingsService.testPaystackConnection();
  }
}
