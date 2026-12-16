import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ProjectDocument = Project & Document;

export type ProjectStatus =
  | 'draft'
  | 'published'
  | 'completed'
  | 'postponed'
  | 'canceled';

@Schema({ timestamps: true })
export class ProjectGoal {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ default: false })
  completed: boolean;
}
export const ProjectGoalSchema = SchemaFactory.createForClass(ProjectGoal);

@Schema({ timestamps: true })
export class TeamMember {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  role: string;

  @Prop({ trim: true, lowercase: true })
  email?: string;

  @Prop({ trim: true })
  phone?: string;
}
export const TeamMemberSchema = SchemaFactory.createForClass(TeamMember);

@Schema({ timestamps: true })
export class ProjectExpense {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ required: true, min: 0 })
  amount: number;

  @Prop({ required: true })
  date: string;

  @Prop({ trim: true })
  notes?: string;
}
export const ProjectExpenseSchema =
  SchemaFactory.createForClass(ProjectExpense);

@Schema({ timestamps: true })
export class ProjectDonation {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  donorName: string;

  @Prop({ trim: true, lowercase: true })
  donorEmail?: string;

  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({
    type: String,
    default: 'bank_transfer',
    enum: ['paystack', 'bank_transfer', 'cash', 'other'],
  })
  paymentMethod: 'paystack' | 'bank_transfer' | 'cash' | 'other';

  @Prop({
    type: String,
    default: 'approved',
    enum: ['pending', 'approved', 'rejected'],
  })
  paymentStatus?: 'pending' | 'approved' | 'rejected';

  @Prop({ trim: true })
  paystackReference?: string;

  @Prop({ trim: true })
  note?: string;

  @Prop({ default: false })
  anonymous: boolean;
}
export const ProjectDonationSchema =
  SchemaFactory.createForClass(ProjectDonation);

@Schema({ timestamps: true })
export class Project {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ required: true })
  proposedDate: string;

  @Prop({ default: '', trim: true })
  description: string;

  @Prop({
    type: String,
    default: 'draft',
    enum: ['draft', 'published', 'completed', 'postponed', 'canceled'],
  })
  status: ProjectStatus;

  @Prop({ default: 0, min: 0 })
  budgetAmount: number;

  @Prop({ type: [ProjectGoalSchema], default: [] })
  goals: ProjectGoal[];

  @Prop({ type: [TeamMemberSchema], default: [] })
  coreTeam: TeamMember[];

  @Prop({ type: [ProjectExpenseSchema], default: [] })
  expenses: ProjectExpense[];

  @Prop({ type: [ProjectDonationSchema], default: [] })
  donations: ProjectDonation[];

  @Prop({ trim: true })
  completionReview?: string;

  @Prop()
  completedAt?: Date;

  @Prop({ trim: true })
  statusReason?: string;

  @Prop()
  postponedToDate?: string;

  @Prop()
  publishedAt?: Date;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
