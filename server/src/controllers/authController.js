import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.valid.body;

  if (await User.exists({ email })) throw AppError.conflict('An account with this email already exists');

  const user = await User.create({ name, email, password }); // password hashed by the pre-save hook
  res.status(201).json({ data: { token: signToken(user._id), user } });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.valid.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for "no such user" and "wrong password", so the API does not
  // reveal which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw AppError.unauthorized('Invalid email or password');
  }

  res.json({ data: { token: signToken(user._id), user } });
}

// GET /api/auth/me
export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw AppError.unauthorized('User no longer exists');
  res.json({ data: { user } });
}
