import type { CategoryBreakdownEntry, Transaction } from '../types';
import { daysBetween, getActiveCurrency, parseISODate, toISODate } from './format';
import { categoryBreakdown, sortTransactions, totalIn, totalOut } from './stats';

export interface Report {
  /** First and last day covered, ISO YYYY-MM-DD. */
  from: string;
  to: string;
  days: number;
  received: number;
  spent: number;
  noSpendDays: number;
  categories: CategoryBreakdownEntry[];
  /** Newest first. */
  entries: Transaction[];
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
    entries,
  };
}

function cell(value: string | number): string {
  if (typeof value === 'number') return String(Math.round(value * 100) / 100);
  // A spreadsheet would run a note that starts like a formula.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The report as a CSV file that Excel and Google Sheets open. */
export function reportToCsv(report: Report, period: string): string {
  const money = `Amount (${getActiveCurrency()})`;
  const rows: (string | number)[][] = [
    ['Pocmon analytics', period],
    ['From', report.from],
    ['To', report.to],
    ['Days covered', report.days],
    [],
    ['Summary', money],
    ['Money received', report.received],
    ['Money spent', report.spent],
    ['Received minus spent', report.received - report.spent],
    ['Average spent per day', report.spent / report.days],
    ['Days without spending', report.noSpendDays],
    [],
    ['Spending by category', money, 'Share (%)'],
    ...report.categories.map((c) => [c.category, c.total, c.percent]),
    [],
    ['Date', 'Type', 'Category', money, 'Note'],
    ...report.entries.map((t) => [t.date, t.type === 'in' ? 'Received' : 'Spent', t.category, t.amount, t.note ?? '']),
  ];
  // The mark at the start tells Excel that the file is UTF-8.
  return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
