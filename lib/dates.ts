/**
 * Date helpers for the planner.
 *
 * Everything is a local YYYY-MM-DD string. The API's column is a DATE with no
 * time, so going through Date.toISOString() would shift the day by one in any
 * timezone behind UTC — which is most of the Americas.
 */

export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

/** The Monday on or before the given date. */
export function startOfWeek(d: Date): Date {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const weekday = (start.getDay() + 6) % 7; // Monday = 0
  return addDays(start, -weekday);
}

export function weekDays(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function isToday(d: Date): boolean {
  return toKey(d) === toKey(new Date());
}

export function dayLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function dayNumber(d: Date): string {
  return String(d.getDate());
}

/**
 * "Dec 21 – Dec 27".
 *
 * Both ends carry their month: dropping it from the first produces
 * "21 – December 27" in locales that put the month first, and
 * "December 21 – 27" is only right in some of them.
 */
export function weekLabel(weekStart: Date): string {
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${fmt(weekStart)} – ${fmt(addDays(weekStart, 6))}`;
}

export function longDate(key: string): string {
  return fromKey(key).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}
