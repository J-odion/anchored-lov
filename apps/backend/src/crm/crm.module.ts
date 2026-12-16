import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CrmService } from './crm.service.js';
import { CrmController } from './crm.controller.js';
import { Contact, ContactSchema } from './schemas/contact.schema.js';
import {
  EmailCampaign,
  EmailCampaignSchema,
} from './schemas/email-campaign.schema.js';
import {
  FormSubmission,
  FormSubmissionSchema,
  IntakeForm,
  IntakeFormSchema,
} from './schemas/intake-form.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { EmailModule } from '../email/email.module.js';
import { SettingsModule } from '../settings/settings.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Contact.name, schema: ContactSchema },
      { name: EmailCampaign.name, schema: EmailCampaignSchema },
      { name: IntakeForm.name, schema: IntakeFormSchema },
      { name: FormSubmission.name, schema: FormSubmissionSchema },
    ]),
    AuthModule,
    EmailModule,
    SettingsModule,
  ],
  providers: [CrmService],
  controllers: [CrmController],
  exports: [CrmService],
})
export class CrmModule {}
