import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller.js';
import { SettingsModule } from '../settings/settings.module.js';
import { CrmModule } from '../crm/crm.module.js';
import { ProjectsModule } from '../projects/projects.module.js';

@Module({
  imports: [SettingsModule, CrmModule, ProjectsModule],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
