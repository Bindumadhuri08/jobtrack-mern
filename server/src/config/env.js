import dotenv from 'dotenv';

// Load variables from server/.env into process.env (quiet: no console banner).
dotenv.config({ quiet: true });

const NODE_ENV = process.env.NODE_ENV || 'development';

// One place that reads process.env. Every other file imports `env` from here,
// so configuration is easy to find and defaults are explicit.
export const env = {
  NODE_ENV,
  isProduction: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
  PORT: Number(process.env.PORT) || 5000,
  // Empty in development means "use an in-memory MongoDB" (see config/db.js).
  MONGO_URI: process.env.MONGO_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

// Fail fast: never run production with a missing database or a guessable secret.
if (env.isProduction) {
  if (!env.MONGO_URI) throw new Error('MONGO_URI must be set in production');
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in production');
}
