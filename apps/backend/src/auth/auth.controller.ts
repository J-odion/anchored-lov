import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { AdminLoginDto } from './dto/admin-login.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { CreateTeamUserDto } from './dto/create-team-user.dto.js';
import { AdminGuard } from './admin.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  login(@Body() dto: AdminLoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @UseGuards(AdminGuard)
  @Get('verify')
  verify(@Req() req: any) {
    return {
      authenticated: true,
      user: req.adminUser ?? null,
    };
  }

  @UseGuards(AdminGuard)
  @Post('change-password')
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(
      req.adminUser?.email,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @UseGuards(AdminGuard)
  @Get('users')
  listUsers() {
    return this.authService.listUsers();
  }

  @UseGuards(AdminGuard)
  @Post('users')
  createUser(@Body() dto: CreateTeamUserDto) {
    return this.authService.createUser(dto);
  }

  @UseGuards(AdminGuard)
  @Delete('users/:id')
  deleteUser(@Param('id') id: string, @Req() req: any) {
    return this.authService.deleteUser(id, req.adminUser?.email);
  }
}
