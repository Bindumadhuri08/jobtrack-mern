import mongoose from 'mongoose';
import { Application, STATUSES } from '../models/Application.js';
import { SORT_OPTIONS } from '../validators/applicationSchemas.js';
import { AppError } from '../utils/AppError.js';

const FOLLOW_UP_WINDOW_DAYS = 7;

// Escape characters that have a meaning in regular expressions, so a search for
// "C++" or ".*" is treated as plain text (and cannot build an expensive regex).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every lookup includes the owner, so another user's id simply returns 404.
async function findOwned(req) {
  const application = await Application.findOne({ _id: req.valid.params.id, user: req.user.id });
  if (!application) throw AppError.notFound('Application not found');
  return application;
}

// GET /api/applications?status=&search=&sort=&page=&limit=
export async function listApplications(req, res) {
  const { status, search, sort, page, limit } = req.valid.query;

  const filter = { user: req.user.id };
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { position: pattern }];
  }

  // Run the page query and the count in parallel.
  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    data: items,
    meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/applications/stats
export async function getStats(req, res) {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const windowEnd = new Date(Date.now() + FOLLOW_UP_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [grouped, followUps, recent] = await Promise.all([
    // Count applications per status in the database instead of loading them all.
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    // Active applications whose follow-up is overdue or due in the next 7 days.
    Application.find({
      user: userId,
      status: { $in: ['wishlist', 'applied', 'interview'] },
      followUpDate: { $ne: null, $lte: windowEnd },
    })
      .sort({ followUpDate: 1 })
      .limit(5),
    Application.find({ user: userId }).sort({ createdAt: -1 }).limit(5),
  ]);

  // Always return every status, even those with zero applications.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  // Response rate: share of submitted applications that got any answer.
  const submitted = total - byStatus.wishlist;
  const responded = byStatus.interview + byStatus.offer + byStatus.rejected;
  const responseRate = submitted > 0 ? Math.round((responded / submitted) * 100) : 0;

  res.json({ data: { total, byStatus, responseRate, followUps, recent } });
}

// GET /api/applications/:id
export async function getApplication(req, res) {
  res.json({ data: await findOwned(req) });
}

// POST /api/applications
export async function createApplication(req, res) {
  const application = await Application.create({ ...req.valid.body, user: req.user.id });
  res.status(201).json({ data: application });
}

// PATCH /api/applications/:id
export async function updateApplication(req, res) {
  const application = await findOwned(req);
  application.set(req.valid.body);

  // Re-check the date rule against the merged document: the request may change
  // only one of the two dates.
  if (application.followUpDate && application.followUpDate < application.appliedDate) {
    throw AppError.badRequest('Validation failed', [
      { field: 'followUpDate', message: 'Follow-up date cannot be before the applied date' },
    ]);
  }

  await application.save(); // runs the Mongoose schema validators too
  res.json({ data: application });
}

// DELETE /api/applications/:id
export async function deleteApplication(req, res) {
  const application = await findOwned(req);
  await application.deleteOne();
  res.status(204).end();
}
