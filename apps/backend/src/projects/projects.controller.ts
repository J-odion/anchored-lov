import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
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
  UpdateDonationStatusDto,
  UpdateGoalDto,
} from './dto/project-items.dto.js';
import { AdminGuard } from '../auth/admin.guard.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // Public routes
  @Get('public')
  findPublic() {
    return this.projectsService.findPublic();
  }

  @Post(':id/donations/public')
  recordPublicDonation(
    @Param('id') id: string,
    @Body() dto: PublicDonationDto,
  ) {
    return this.projectsService.recordPublicDonation(id, dto);
  }

  // Admin routes
  @UseGuards(AdminGuard)
  @Get()
  findAllAdmin() {
    return this.projectsService.findAllAdmin();
  }

  @UseGuards(AdminGuard)
  @Get(':id')
  findOneAdmin(@Param('id') id: string) {
    return this.projectsService.findOneAdmin(id);
  }

  @UseGuards(AdminGuard)
  @Post()
  create(@Body() dto: CreateProjectDto) {
    return this.projectsService.create(dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.projectsService.update(id, dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateProjectStatusDto) {
    return this.projectsService.updateStatus(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id')
  deleteProject(@Param('id') id: string) {
    return this.projectsService.deleteProject(id);
  }

  // Goals
  @UseGuards(AdminGuard)
  @Post(':id/goals')
  addGoal(@Param('id') id: string, @Body() dto: CreateGoalDto) {
    return this.projectsService.addGoal(id, dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id/goals/:goalId')
  updateGoal(
    @Param('id') id: string,
    @Param('goalId') goalId: string,
    @Body() dto: UpdateGoalDto,
  ) {
    return this.projectsService.updateGoal(id, goalId, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id/goals/:goalId')
  removeGoal(@Param('id') id: string, @Param('goalId') goalId: string) {
    return this.projectsService.removeGoal(id, goalId);
  }

  // Core Team
  @UseGuards(AdminGuard)
  @Post(':id/team')
  addTeamMember(@Param('id') id: string, @Body() dto: AddTeamMemberDto) {
    return this.projectsService.addTeamMember(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id/team/:memberId')
  removeTeamMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    return this.projectsService.removeTeamMember(id, memberId);
  }

  // Expenses
  @UseGuards(AdminGuard)
  @Post(':id/expenses')
  addExpense(@Param('id') id: string, @Body() dto: AddExpenseDto) {
    return this.projectsService.addExpense(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id/expenses/:expenseId')
  removeExpense(
    @Param('id') id: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.projectsService.removeExpense(id, expenseId);
  }

  // Donations (Admin manual/offline recording)
  @UseGuards(AdminGuard)
  @Post(':id/donations')
  recordDonation(@Param('id') id: string, @Body() dto: RecordDonationDto) {
    return this.projectsService.recordDonation(id, dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id/donations/:donationId/status')
  updateDonationStatus(
    @Param('id') id: string,
    @Param('donationId') donationId: string,
    @Body() dto: UpdateDonationStatusDto,
  ) {
    return this.projectsService.updateDonationStatus(
      id,
      donationId,
      dto.paymentStatus,
    );
  }

  @UseGuards(AdminGuard)
  @Delete(':id/donations/:donationId')
  removeDonation(
    @Param('id') id: string,
    @Param('donationId') donationId: string,
  ) {
    return this.projectsService.removeDonation(id, donationId);
  }
}
