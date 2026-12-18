import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Any request that reached this point matched no route. */
export function notFound(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error handler (Express recognises it by its 4 arguments).
 * Converts every error into one consistent JSON shape:
 *   { error: { message, details? } }
 * Known library errors get a meaningful status code; anything unexpected
 * becomes a 500 whose internal message is hidden in production.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const error = normalise(err);

  if (error.statusCode >= 500 && !env.isTest) console.error(err);

  const body = { message: error.message };
  if (error.details) body.details = error.details;
  res.status(error.statusCode).json({ error: body });
}

function normalise(err) {
  if (err instanceof AppError) return err;

  // Invalid JSON in the request body (thrown by express.json()).
  if (err.type === 'entity.parse.failed') return AppError.badRequest('Request body is not valid JSON');

  // Mongoose schema validation (a safety net behind the zod validation).
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return AppError.badRequest('Validation failed', details);
  }
  // A malformed ObjectId reached a query.
  if (err instanceof mongoose.Error.CastError) return AppError.badRequest(`Invalid value for ${err.path}`);

  // Unique index violation (e.g. registering an email twice in a race).
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return AppError.conflict(`That ${field} is already in use`);
  }

  if (err.name === 'TokenExpiredError') return AppError.unauthorized('Session expired, please log in again');
  if (err.name === 'JsonWebTokenError') return AppError.unauthorized('Invalid token');

  const status = err.statusCode || err.status || 500;
  if (status < 500) return new AppError(status, err.message);
  return new AppError(500, env.isProduction ? 'Something went wrong' : err.message);
}
