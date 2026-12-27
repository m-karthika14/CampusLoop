const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses a "YYYY-MM-DD" string into a UTC midnight Date. Returns null for a bad format or
 * a calendar date that does not exist (e.g. 2026-02-30, which `Date` would otherwise roll
 * forward into March).
 */
export function parseDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return null;

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;

  const [year, month, day] = value.split('-').map(Number);
  const roundTrips =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return roundTrips ? date : null;
}

export function todayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Half-open intervals [aStart, aEnd) and [bStart, bEnd): a booking ending the day another
 * begins does not conflict with it. Use this exact convention everywhere date ranges are
 * compared, so the UI, validation and Smart Match (Phase 7) never disagree.
 */
export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}
