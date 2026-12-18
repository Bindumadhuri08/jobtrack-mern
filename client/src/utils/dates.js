/** "2026-12-17T00:00:00.000Z" -> "17 Dec 2026" (or "-" when empty). */
export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Date -> "YYYY-MM-DD" for <input type="date">. */
export function toDateInput(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export function todayInput() {
  return toDateInput(new Date());
}

/** Whole days from today until the date (negative = overdue). Compared in UTC to match how dates are stored. */
export function daysUntil(value) {
  const day = 24 * 60 * 60 * 1000;
  const today = Date.parse(todayInput());
  const target = Date.parse(toDateInput(value));
  return Math.round((target - today) / day);
}
