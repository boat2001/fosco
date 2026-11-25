// Opening hours. Ghana keeps GMT all year, so UTC is local time.

import { useEffect, useState } from 'react';

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SCHEDULES = {
  regular: 'Semester hours',
  exam: 'Examination period',
  vacation: 'Vacation hours',
};

const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** "21:00" -> "9:00 pm" */
export function formatTime(hhmm) {
  const mins = toMinutes(hhmm);
  if (mins == null) return '';
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

const isOpenDay = (d) => d && toMinutes(d.open) != null && toMinutes(d.close) != null;

/** The week currently in force, Sunday first. */
export function activeWeek(settings) {
  const key = settings?.schedule || 'regular';
  return settings?.hours?.[key] || settings?.hours?.regular || [];
}

/**
 * Groups consecutive days with the same hours, Monday first:
 * [{ label: 'Monday – Friday', time: '9:00 am – 9:00 pm' }, …]
 */
export function groupWeek(week) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const days = order.map((n) => week.find((d) => d.day === n) || { day: n });
  const groups = [];
  for (const d of days) {
    const time = isOpenDay(d) ? `${formatTime(d.open)} – ${formatTime(d.close)}` : 'Closed';
    const last = groups[groups.length - 1];
    if (last && last.time === time) last.days.push(d.day);
    else groups.push({ days: [d.day], time });
  }
  return groups.map((g) => ({
    ...g,
    label: g.days.length === 1
      ? DAY_NAMES[g.days[0]]
      : g.days.length === 2
        ? `${DAY_NAMES[g.days[0]]} & ${DAY_NAMES[g.days[1]]}`
        : `${DAY_NAMES[g.days[0]]} – ${DAY_NAMES[g.days[g.days.length - 1]]}`,
  }));
}

/** Whether the library is open at `now`, and the next change, in plain words. */
export function openStatus(settings, now = new Date()) {
  const week = activeWeek(settings);
  const today = now.toISOString().slice(0, 10);
  const closure = (settings?.closures || []).find((c) => c.date === today);
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const day = week.find((d) => d.day === now.getUTCDay());

  if (!closure && isOpenDay(day) && minutes >= toMinutes(day.open) && minutes < toMinutes(day.close)) {
    return { open: true, text: `Open now until ${formatTime(day.close)}` };
  }

  // Look ahead up to a week for the next opening.
  for (let i = 0; i < 8; i++) {
    const date = new Date(now.getTime() + i * 86400000);
    const iso = date.toISOString().slice(0, 10);
    const d = week.find((x) => x.day === date.getUTCDay());
    if (!isOpenDay(d) || (settings?.closures || []).some((c) => c.date === iso)) continue;
    if (i === 0 && minutes >= toMinutes(d.open)) continue;
    const when = i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY_NAMES[date.getUTCDay()];
    return {
      open: false,
      text: `${closure ? `Closed today (${closure.reason || 'closure'})` : 'Closed now'}. Opens ${when} at ${formatTime(d.open)}`,
    };
  }
  return { open: false, text: closure ? `Closed today: ${closure.reason}` : 'Closed' };
}

/** Re-evaluates the open status every minute. */
export function useOpenStatus(settings) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return openStatus(settings, now);
}

/** Upcoming closures, soonest first. */
export const upcomingClosures = (settings, now = new Date()) =>
  (settings?.closures || [])
    .filter((c) => c.date >= now.toISOString().slice(0, 10))
    .sort((a, b) => a.date.localeCompare(b.date));
