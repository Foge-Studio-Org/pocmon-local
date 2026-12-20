import { toISODate } from './format';

export interface CalendarCell {
  date: Date;
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  isPast: boolean;
}

/** Sunday-first weekday initials, matching the design week strip. */
export const WEEKDAY_INITIALS: readonly string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Build a 6-row × 7-col month grid (Sunday-first) covering `month`, padded
 * with trailing/leading days from adjacent months.
 */
export function buildMonthGrid(month: Date, now: Date = new Date()): CalendarCell[] {
  const today = startOfDay(now).getTime();
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(first);
  gridStart.setDate(1 - first.getDay()); // back up to the Sunday on/before the 1st

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const stamp = startOfDay(date).getTime();
    cells.push({
      date,
      iso: toISODate(date),
      day: date.getDate(),
      inCurrentMonth: date.getMonth() === month.getMonth(),
      isToday: stamp === today,
      isFuture: stamp > today,
      isPast: stamp < today,
    });
  }
  return cells;
}

export function addMonths(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1);
}

export function isFutureISO(iso: string, now: Date = new Date()): boolean {
  const today = startOfDay(now).getTime();
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day).getTime() > today;
}
