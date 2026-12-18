import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connect Mongoose to MongoDB.
 *
 * - If MONGO_URI is set (local MongoDB or MongoDB Atlas), connect to it.
 * - Otherwise, in development only, start a throw-away in-memory MongoDB so the
 *   project runs with zero setup. Data is lost when the server stops.
 *
 * Returns true when the in-memory database is used (the caller then seeds demo data).
 */
export async function connectDB() {
  let uri = env.MONGO_URI;
  let inMemory = false;

  if (!uri) {
    if (env.isProduction) throw new Error('MONGO_URI is required in production');
    // Imported lazily: it is a devDependency and is not needed when a real DB is configured.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('jobtrack');
    inMemory = true;
    console.warn('[db] MONGO_URI not set - using an in-memory MongoDB (data resets on restart)');
  }

  await mongoose.connect(uri);
  console.log(`[db] connected to ${mongoose.connection.name}`);
  return inMemory;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
