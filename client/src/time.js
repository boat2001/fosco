// Date helpers shared by the Portal feed and the noticeboard archive.

const DAY = 86400000;

/* SQLite hands back "2026-09-03 08:14:00" in UTC, which Safari refuses to parse. */
export const parseSqlTime = (value) => {
  if (!value) return null;
  const d = new Date(String(value).replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime()) ? null : d;
};

export const startOfDay = (d) => {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
};

/** "just now" / "2 hours ago" / "Monday" / "12 Jun" — whichever takes least effort to place. */
export function relativeTime(date, now) {
  if (!date) return '';
  const mins = Math.round((now - date) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString('en-GB', { weekday: 'long' });
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Counted in whole days, so "2 days left" never disagrees with the calendar. */
export const daysUntil = (date, now) =>
  date ? Math.round((startOfDay(date) - startOfDay(now)) / DAY) : null;

export function countdownLabel(days) {
  if (days === null) return '';
  if (days < 0) return 'Passed';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days} days`;
}

export const greeting = (now) => {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};
