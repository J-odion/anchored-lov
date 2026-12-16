import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb://localhost:27017/anchored-lov';

const leadSchema = new mongoose.Schema({
  name: String, email: String, phone: String, service: String, message: String, status: String,
}, { timestamps: true });

const clientSchema = new mongoose.Schema({
  name: String, email: String, phone: String, location: String, service: String, sessionType: String,
  preferredDate: String, preferredTime: String, needs: String, status: String, paystackReference: String, amountPaid: Number,
}, { timestamps: true });

const subscriberSchema = new mongoose.Schema({
  email: String, status: String,
}, { timestamps: true });

const Lead = mongoose.models.Lead || mongoose.model('Lead', leadSchema);
const Client = mongoose.models.Client || mongoose.model('Client', clientSchema);
const Subscriber = mongoose.models.Subscriber || mongoose.model('Subscriber', subscriberSchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to DB');

  await Lead.deleteMany({});
  await Client.deleteMany({});
  await Subscriber.deleteMany({});
  console.log('Cleared existing data');

  const today = new Date();
  
  await Lead.insertMany([
    { name: 'Sarah Johnson', email: 'sarah.j@example.com', phone: '08012345678', service: 'Marriage & Couples', message: 'We need help with communication.', status: 'new', createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 2) },
    { name: 'Michael Smith', email: 'mike@example.com', phone: '09087654321', service: 'Individual Counseling', message: 'Struggling with work stress.', status: 'contacted', createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 5) },
    { name: 'Grace Adebayo', email: 'grace@example.com', phone: '', service: '', message: 'Just general inquiry.', status: 'new', createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 10) },
  ]);

  await Client.insertMany([
    { name: 'David & Mary', email: 'david@example.com', phone: '07011112222', location: 'Lagos', service: 'Marriage & Couples (6-session package)', sessionType: 'Online', preferredDate: '2026-11-15', preferredTime: '10:00', needs: 'Rebuilding trust', status: 'booked', paystackReference: 'ref_123', amountPaid: 550, createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 1) },
    { name: 'Esther Okafor', email: 'esther@example.com', phone: '08122223333', location: 'Abuja', service: 'Individual Counseling', sessionType: 'Phone Call', preferredDate: '2026-11-18', preferredTime: '14:00', needs: 'Anxiety management', status: 'active', paystackReference: 'ref_456', amountPaid: 50, createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 3) },
    { name: 'Tunde Family', email: 'tunde@example.com', phone: '09033334444', location: 'Port Harcourt', service: 'Family Life Counseling', sessionType: 'Online', preferredDate: '2026-11-20', preferredTime: '16:00', needs: 'Parenting support', status: 'onboarding', paystackReference: 'ref_789', amountPaid: 150, createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 7) },
    { name: 'John Doe', email: 'john@example.com', phone: '08099998888', location: 'London', service: 'Individual Counseling', sessionType: 'Online', preferredDate: '2026-11-22', preferredTime: '09:00', needs: 'Grief counseling', status: 'booked', paystackReference: 'ref_012', amountPaid: 50, createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 15) },
  ]);

  await Subscriber.insertMany([
    { email: 'newsletter1@example.com', status: 'active' },
    { email: 'newsletter2@example.com', status: 'active' },
    { email: 'newsletter3@example.com', status: 'unsubscribed' },
  ]);

  console.log('Seed completed successfully');
  await mongoose.disconnect();
}

seed().catch(console.error);
