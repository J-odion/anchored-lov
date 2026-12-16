import mongoose from 'mongoose';

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/anchored-lov';

const contactSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    name: String,
    phone: String,
    location: String,
    isSubscriber: { type: Boolean, default: false },
    status: { type: String, default: 'lead' },
    inquiries: [
      {
        service: String,
        message: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    bookings: [
      {
        service: String,
        sessionType: String,
        preferredDate: String,
        preferredTime: String,
        needs: String,
        paystackReference: String,
        amountPaid: Number,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    emailLogs: [
      {
        subject: String,
        message: String,
        resendId: String,
        sentAt: { type: Date, default: Date.now },
      },
    ],
    clinicalNotes: [
      {
        content: String,
        author: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const projectSchema = new mongoose.Schema(
  {
    name: String,
    slug: { type: String, unique: true },
    proposedDate: String,
    description: String,
    status: String,
    budgetAmount: Number,
    goals: [{ title: String, description: String, completed: Boolean }],
    coreTeam: [{ name: String, role: String, email: String }],
    expenses: [
      { title: String, category: String, amount: Number, date: String, notes: String },
    ],
    donations: [
      {
        donorName: String,
        donorEmail: String,
        amount: Number,
        paymentMethod: String,
        paystackReference: String,
        note: String,
        anonymous: Boolean,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    completionReview: String,
    statusReason: String,
    publishedAt: Date,
  },
  { timestamps: true },
);

const Contact =
  mongoose.models.Contact || mongoose.model('Contact', contactSchema);
const Project =
  mongoose.models.Project || mongoose.model('Project', projectSchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  await Contact.deleteMany({});
  await Contact.insertMany([
    {
      name: 'David & Mary Okafor',
      email: 'david.mary@example.com',
      phone: '+234 701 111 2222',
      location: 'Lagos, Nigeria',
      status: 'client',
      isSubscriber: true,
      bookings: [
        {
          service: 'Marriage & Couples (6-session package)',
          sessionType: 'Online (Zoom/Google Meet)',
          preferredDate: '2026-12-20',
          preferredTime: '10:00',
          needs: 'Rebuilding trust and strengthening communication.',
          paystackReference: 'seed_ref_001',
          amountPaid: 825000,
          createdAt: new Date(now - day * 2),
        },
      ],
      clinicalNotes: [
        {
          content:
            'Completed initial 15-minute intake call. Both partners eager to engage with weekly communication exercises.',
          author: 'Anchored Love Admin',
          createdAt: new Date(now - day),
        },
      ],
    },
    {
      name: 'Esther Adeyemi',
      email: 'esther.a@example.com',
      phone: '+234 812 222 3333',
      location: 'Abuja, Nigeria',
      status: 'client',
      isSubscriber: false,
      bookings: [
        {
          service: 'Individual Counseling',
          sessionType: 'Phone Call',
          preferredDate: '2026-12-22',
          preferredTime: '14:00',
          needs: 'Grief recovery and anxiety support.',
          paystackReference: 'seed_ref_002',
          amountPaid: 75000,
          createdAt: new Date(now - day * 5),
        },
      ],
    },
    {
      name: 'Sarah Johnson',
      email: 'sarah.j@example.com',
      phone: '+234 801 234 5678',
      status: 'lead',
      isSubscriber: true,
      inquiries: [
        {
          service: 'Premarital',
          message:
            'My fiancé and I are getting married in March and would love to book premarital counseling.',
          createdAt: new Date(now - day * 3),
        },
      ],
    },
    {
      name: 'Michael Balogun',
      email: 'mike.b@example.com',
      status: 'lead',
      isSubscriber: true,
      inquiries: [
        {
          service: 'Family',
          message: 'Looking for blended family guidance sessions.',
          createdAt: new Date(now - day * 6),
        },
      ],
    },
  ]);

  await Project.deleteMany({});
  await Project.insertMany([
    {
      name: 'Abuja Marriage Restoration Retreat',
      slug: 'abuja-marriage-restoration-retreat',
      proposedDate: '2027-02-14',
      description:
        'A two-day faith-centered couples retreat providing counseling workshops, prayer sessions, and subsidized seats for 40 families.',
      status: 'published',
      publishedAt: new Date(now - day * 4),
      budgetAmount: 1500000,
      goals: [
        {
          title: 'Sponsor 40 couples from local communities',
          description: 'Cover retreat materials and lunch for all participants',
          completed: false,
        },
        {
          title: 'Secure retreat venue & counseling facilitators',
          description: 'Confirm auditorium and 4 certified counselors',
          completed: true,
        },
      ],
      coreTeam: [
        {
          name: 'Folashade Bamitale-Laizer',
          role: 'Lead Counselor & Visionary',
          email: 'anchoredlovecounsel@gmail.com',
        },
        {
          name: 'Chidi Nwosu',
          role: 'Operations & Logistics Lead',
        },
      ],
      donations: [
        {
          donorName: 'Grace & Tunde A.',
          donorEmail: 'grace.tunde@example.com',
          amount: 500000,
          paymentMethod: 'bank_transfer',
          note: 'Rooting for stronger marriages!',
          anonymous: false,
          createdAt: new Date(now - day * 2),
        },
        {
          donorName: 'Anonymous Partner',
          amount: 250000,
          paymentMethod: 'paystack',
          paystackReference: 'seed_cause_001',
          anonymous: true,
          createdAt: new Date(now - day),
        },
      ],
      expenses: [
        {
          title: 'Venue Deposit',
          category: 'Venue',
          amount: 350000,
          date: '2026-12-10',
          notes: '50% deposit for retreat hall',
        },
      ],
    },
  ]);

  console.log('Seed completed successfully (contacts + projects)');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
