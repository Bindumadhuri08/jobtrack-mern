import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDemoData } from './scripts/seedData.js';

async function start() {
  const inMemory = await connectDB();

  // The in-memory database starts empty, so give reviewers something to look at.
  if (inMemory) await seedDemoData();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[api] listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // Close connections cleanly on Ctrl+C / container stop.
  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[api] failed to start:', err);
  process.exit(1);
});
