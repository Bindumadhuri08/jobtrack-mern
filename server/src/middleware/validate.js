import { AppError } from '../utils/AppError.js';

/**
 * Validate one part of the request (body, query or params) with a zod schema.
 *
 * On success the parsed, cleaned value is stored in req.valid[source]
 * (trimmed strings, coerced numbers/dates, unknown keys removed), so controllers
 * only ever read validated data. On failure we respond 400 with a list of
 * { field, message } so the frontend can show the error next to the right input.
 *
 * (Express 5 makes req.query read-only, which is why results go to req.valid.)
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(AppError.badRequest('Validation failed', details));
  }
  req.valid = { ...req.valid, [source]: result.data };
  return next();
};
