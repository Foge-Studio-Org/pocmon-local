import type { FinanceStats } from '../types';
import { formatINR, parseISODate } from './format';
import { leftToSpend } from './stats';

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0];
}

/** Greets the person by name for the time of day, or for their birthday. */
export function greeting(firstName: string, dob?: string, now: Date = new Date()): string {
  const birth = dob ? parseISODate(dob) : null;
  const hour = now.getHours();
  let words = 'Good evening';
  if (birth && birth.getMonth() === now.getMonth() && birth.getDate() === now.getDate()) words = 'Happy birthday';
  else if (hour >= 5 && hour < 12) words = 'Good morning';
  else if (hour >= 12 && hour < 17) words = 'Good afternoon';
  return firstName ? `${words}, ${firstName}` : words;
}

/** The most useful thing to know today, from the person's own entries. */
export function dayNote(
  stats: Pick<FinanceStats, 'budget' | 'totalIn' | 'currentBalance' | 'noSpendStreak' | 'transactionCount'>,
  now: Date = new Date(),
): string {
  const { budget, noSpendStreak, transactionCount } = stats;
  // Near or over the limit has its own warning on the Overview.
  if (budget.state === 'safe') {
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = lastDay - now.getDate() + 1;
    const perDay = Math.floor(leftToSpend(stats) / daysLeft);
    if (perDay >= 1) {
      const month = now.toLocaleDateString('en-IN', { month: 'long' });
      return daysLeft === 1
        ? `You can spend ${formatINR(perDay)} today and stay within your budget.`
        : `You can spend ${formatINR(perDay)} a day for the rest of ${month}.`;
    }
  }
  if (noSpendStreak > 0) return `${noSpendStreak} ${noSpendStreak === 1 ? 'day' : 'days'} without spending.`;
  if (transactionCount === 0) return 'Add your first entry with the plus button below.';
  return 'Your balance and no-spend streak';
}
