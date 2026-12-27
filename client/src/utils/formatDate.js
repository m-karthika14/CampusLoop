/** Formats a "YYYY-MM-DD" date-only string for display, without any timezone conversion. */
export function formatDate(dateOnly) {
  const [year, month, day] = dateOnly.split('-');
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
