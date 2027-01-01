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
  hasTarget = false,
): string {
  const { budget, currentBalance, noSpendStreak, transactionCount } = stats;
  // Near or over the limit has its own warning on the Overview.
  if (budget.state === 'safe' || budget.state === 'unset') {
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = lastDay - now.getDate() + 1;
    const left = budget.state === 'unset' ? currentBalance : leftToSpend(stats);
    const perDay = Math.floor(left / daysLeft);
    if (perDay >= 1) {
      const month = now.toLocaleDateString('en-IN', { month: 'long' });
      const spend = `You can spend ${formatINR(perDay)} ${daysLeft === 1 ? 'today' : `a day for the rest of ${month}`}`;
      // Say what limits the figure, or it looks wrong next to the balance.
      if (budget.state === 'unset') return hasTarget ? `${spend}, if you save nothing for your target.` : `${spend}.`;
      const but = left < budget.remaining ? `, but your balance is ${formatINR(left)}` : '';
      return `${spend}. Your budget has ${formatINR(budget.remaining)} left${but}.`;
    }
  }
  if (noSpendStreak > 0) return `${noSpendStreak} ${noSpendStreak === 1 ? 'day' : 'days'} without spending.`;
  if (transactionCount === 0) return 'Add your first entry with the plus button below.';
  return 'Your balance and no-spend streak';
}
