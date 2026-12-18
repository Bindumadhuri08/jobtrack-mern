import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

/**
 * Builds the Express app without starting it, so tests (supertest) can use it
 * directly and server.js only has to connect the database and listen.
 */
export function createApp() {
  const app = express();

  app.use(helmet()); // secure HTTP headers
  app.use(cors({ origin: env.CLIENT_ORIGIN })); // only our React app may call the API from a browser
  app.use(express.json({ limit: '100kb' })); // parse JSON bodies, reject huge payloads
  if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev')); // request logging

  app.get('/api/health', (_req, res) => res.json({ data: { status: 'ok' } }));
  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  // Must come last: unmatched routes, then the error handler.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
