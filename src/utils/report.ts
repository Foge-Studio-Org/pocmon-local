import type { CategoryBreakdownEntry, Transaction } from '../types';
import { daysBetween, parseISODate, toISODate } from './format';
import { categoryBreakdown, sortTransactions, totalIn, totalOut } from './stats';

/** Spending in equal steps, oldest first. */
export interface Trend {
  unit: 'day' | 'week' | 'month' | 'year';
  /** `from` is the first day of each step, ISO YYYY-MM-DD. */
  bars: { from: string; spent: number }[];
}

export interface Report {
  /** First and last day covered, ISO YYYY-MM-DD. */
  from: string;
  to: string;
  days: number;
  received: number;
  spent: number;
  noSpendDays: number;
  categories: CategoryBreakdownEntry[];
  trend: Trend;
  /** Newest first. */
  entries: Transaction[];
}

/** Longer periods get longer steps, so the bars stay wide enough to see. */
function spendingTrend(entries: readonly Transaction[], from: string, to: string, length: number): Trend {
  const unit = length <= 31 ? 'day' : length <= 120 ? 'week' : length <= 1830 ? 'month' : 'year';
  const start = parseISODate(from) ?? new Date();
  const end = parseISODate(to) ?? new Date();
  const bars: Trend['bars'] = [];
  for (let n = 0; ; n += 1) {
    // Weeks count back from the last day, so the newest one is always complete.
    const first =
      unit === 'day' || unit === 'week'
        ? new Date(end.getFullYear(), end.getMonth(), end.getDate() - (n + 1) * (unit === 'day' ? 1 : 7) + 1)
        : unit === 'month'
          ? new Date(end.getFullYear(), end.getMonth() - n, 1)
          : new Date(end.getFullYear() - n, 0, 1);
    bars.unshift({ from: first > start ? toISODate(first) : from, spent: 0 });
    if (first <= start) break;
  }
  for (const t of entries) {
    if (t.type !== 'out') continue;
    const bar = bars.findLast((b) => b.from <= t.date);
    if (bar) bar.spent += t.amount;
  }
  return { unit, bars };
}

/** The round number at the top of an axis that has to fit `max`. Half of it is round too. */
export function axisTop(max: number): number {
  const power = 10 ** Math.floor(Math.log10(max));
  return ([1, 2, 4, 6, 8, 10].find((step) => step * power >= max) ?? 10) * power;
}

/** The last `days` days including today, or everything when `days` is null. */
export function buildReport(transactions: readonly Transaction[], days: number | null, now: Date = new Date()): Report {
  const today = toISODate(now);
  const dates = transactions.map((t) => t.date).sort();
  const first = dates[0] ?? today;
  const last = dates[dates.length - 1] ?? today;

  let from = first;
  let to = last > today ? last : today;
  if (days !== null) {
    const start = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1));
    // Days before the first entry would water down the averages.
    from = start > first ? start : first < today ? first : today;
    to = today;
  }

  const entries = sortTransactions(transactions.filter((t) => t.date >= from && t.date <= to));
  const length = daysBetween(parseISODate(from) ?? now, parseISODate(to) ?? now) + 1;
  const spendDays = new Set(entries.filter((t) => t.type === 'out').map((t) => t.date)).size;
  return {
    from,
    to,
    days: length,
    received: totalIn(entries),
    spent: totalOut(entries),
    noSpendDays: length - spendDays,
    categories: categoryBreakdown(entries),
    trend: spendingTrend(entries, from, to, length),
    entries,
  };
}
