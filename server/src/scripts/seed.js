// Usage: npm run seed   (needs MONGO_URI in server/.env)
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDemoData } from './seedData.js';

if (!env.MONGO_URI) {
  console.error('[seed] MONGO_URI is not set. The in-memory database is seeded automatically by "npm run dev".');
  process.exit(1);
}

try {
  await connectDB();
  await seedDemoData();
} catch (err) {
  console.error('[seed] failed:', err);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
