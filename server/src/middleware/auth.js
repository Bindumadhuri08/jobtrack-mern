import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

/**
 * Protects a route: requires "Authorization: Bearer <token>".
 * Verifies the JWT signature and expiry, checks the user still exists,
 * then sets req.user = { id } for the controllers.
 *
 * Express 5 forwards errors thrown in async middleware to the error handler,
 * so jwt.verify failures (JsonWebTokenError / TokenExpiredError) are mapped there.
 */
export async function requireAuth(req, _res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

  const payload = jwt.verify(token, env.JWT_SECRET);
  const exists = await User.exists({ _id: payload.sub });
  if (!exists) throw AppError.unauthorized('User no longer exists');

  req.user = { id: payload.sub };
  next();
}

export function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}
