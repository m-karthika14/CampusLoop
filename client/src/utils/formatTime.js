const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

/** "just now", "5 minutes ago", "yesterday", then a plain date once it is more than a week old. */
export function timeAgo(isoDate, now = new Date()) {
  const seconds = Math.round((new Date(isoDate) - now) / 1000);
  const abs = Math.abs(seconds);

  if (abs < 45) return 'just now';
  if (abs < 3600) return RELATIVE.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return RELATIVE.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86400) return RELATIVE.format(Math.round(seconds / 86400), 'day');
  return new Date(isoDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Group heading for a day: Today, Yesterday, or the date. Compared by local calendar day. */
export function dayLabel(isoDate, now = new Date()) {
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(isoDate))) / 86400000);

  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(isoDate).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
}

export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
