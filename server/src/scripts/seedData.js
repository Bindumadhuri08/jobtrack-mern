import { User } from '../models/User.js';
import { Application } from '../models/Application.js';

export const DEMO_USER = { name: 'Demo User', email: 'demo@jobtrack.dev', password: 'Demo@1234' };

const day = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * day);

const SAMPLE_APPLICATIONS = [
  { company: 'Frigga Cloud', position: 'Software Developer Intern', status: 'interview', location: 'Hyderabad', workMode: 'hybrid', appliedDate: daysFromNow(-10), followUpDate: daysFromNow(2), notes: 'Technical assessment: MERN app. Prepare to explain architecture.', salary: 5500 },
  { company: 'Acme Analytics', position: 'Junior Data Engineer', status: 'applied', location: 'Bengaluru', workMode: 'onsite', appliedDate: daysFromNow(-6), followUpDate: daysFromNow(-1), notes: 'Referral from college senior.', salary: 4800 },
  { company: 'Nimbus Labs', position: 'Frontend Developer (React)', status: 'applied', location: 'Remote', workMode: 'remote', appliedDate: daysFromNow(-3), followUpDate: daysFromNow(5), salary: 6200 },
  { company: 'Orbit Systems', position: 'Backend Developer (Node.js)', status: 'rejected', location: 'Pune', workMode: 'onsite', appliedDate: daysFromNow(-30), notes: 'Rejected after the second round. Ask for feedback.', salary: 6000 },
  { company: 'Pixel Forge', position: 'Full Stack Intern', status: 'offer', location: 'Chennai', workMode: 'hybrid', appliedDate: daysFromNow(-25), notes: 'Offer received - decide by the end of the month.', salary: 5200 },
  { company: 'DataWave', position: 'SQL Developer', status: 'wishlist', location: 'Hyderabad', workMode: 'onsite', jobUrl: 'https://example.com/careers/sql-developer' },
];

/**
 * Create the demo user and sample applications.
 * Safe to run more than once: the demo user's applications are replaced.
 */
export async function seedDemoData() {
  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) user = await User.create(DEMO_USER);

  await Application.deleteMany({ user: user._id });
  await Application.insertMany(SAMPLE_APPLICATIONS.map((a) => ({ ...a, user: user._id })));

  console.log(`[seed] demo account ready: ${DEMO_USER.email} / ${DEMO_USER.password}`);
}
