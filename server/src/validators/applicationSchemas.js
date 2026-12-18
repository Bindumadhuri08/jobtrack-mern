import { z } from 'zod';
import { STATUSES, WORK_MODES } from '../models/Application.js';

// HTML forms send "" for an empty date input; treat that as "no date".
const optionalDate = z.preprocess(
  (value) => (value === '' ? null : value),
  z.coerce.date({ error: 'Invalid date' }).nullable().optional(),
);

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), 'Job URL must start with http:// or https://')
  .optional();

// Fields a client may send. Unknown keys (e.g. "user", "_id") are stripped by zod,
// so a client can never reassign a record to another user.
const applicationFields = {
  company: z.string().trim().min(1, 'Company is required').max(100, 'Company is too long'),
  position: z.string().trim().min(1, 'Position is required').max(100, 'Position is too long'),
  status: z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` }).optional(),
  location: z.string().trim().max(100, 'Location is too long').optional(),
  workMode: z.enum(WORK_MODES, { error: `Work mode must be one of: ${WORK_MODES.join(', ')}` }).optional(),
  jobUrl: optionalUrl,
  appliedDate: optionalDate,
  followUpDate: optionalDate,
  salary: z.preprocess(
    (value) => (value === '' ? null : value),
    z.coerce.number().min(0, 'Salary must be non-negative').nullable().optional(),
  ),
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters').optional(),
};

// A follow-up before the application date makes no sense. Only checked when both are present.
const followUpAfterApplied = (data) =>
  !(data.appliedDate && data.followUpDate) || data.followUpDate >= data.appliedDate;
const followUpRule = { message: 'Follow-up date cannot be before the applied date', path: ['followUpDate'] };

export const createApplicationSchema = z.object(applicationFields).refine(followUpAfterApplied, followUpRule);

// PATCH: every field optional, but at least one must be sent.
export const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' })
  .refine(followUpAfterApplied, followUpRule);

export const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  company: { company: 1, createdAt: -1 },
  followUp: { followUpDate: 1, createdAt: -1 },
};

// Query strings are always strings, so numbers are coerced.
export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(Object.keys(SORT_OPTIONS)).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid application id'),
});
