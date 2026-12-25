import type { Badge, BudgetStatus, PromiseResult, Transaction } from '../types';
import { formatINR } from './format';

interface BadgeInputs {
  transactions: readonly Transaction[];
  currentBalance: number;
  hasTarget: boolean;
  /** Progress of the savings target that is furthest along, 0 to 100. */
  targetPercent: number;
  budget: BudgetStatus;
  /** More was spent than received, so the budget is not really being kept. */
  overdrawn: boolean;
  noSpendStreak: number;
  promiseResults: readonly PromiseResult[];
}

/** Starts the id of the "Money in hand" entry, so it is still known after an edit or a sync. */
export const OPENING_ID = 'opening';

/** Entries that count towards badges: all but the money someone already had when they joined. */
export function withoutOpening(transactions: readonly Transaction[]): Transaction[] {
  return transactions.filter((t) => !t.id.startsWith(`${OPENING_ID}-`));
}

/** Fraction toward a threshold, clamped to 0..1. */
function ratio(value: number, target: number): number {
  if (target <= 0) return value > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, value / target));
}

/** Milestone badges unlocked directly from logged data (F7). */
export function buildBadges(inputs: BadgeInputs): Badge[] {
  const { transactions, currentBalance, hasTarget, targetPercent, budget, overdrawn, noSpendStreak, promiseResults } = inputs;
  const underBudget = budget.configured && budget.state === 'safe' && budget.spentThisMonth > 0 && !overdrawn;
  const keptCount = promiseResults.filter((r) => r.status === 'kept').length;
  const txnCount = transactions.length;
  const incomeCount = transactions.filter((t) => t.type === 'in').length;
  const expenseCount = transactions.filter((t) => t.type === 'out').length;

  return [
    {
      id: 'new-user',
      label: 'New user',
      description: 'Joined Pocmon.',
      icon: 'medal',
      unlocked: true,
      progress: 1,
    },
    {
      id: 'first-entry',
      label: 'First entry',
      description: 'Added your first entry.',
      icon: 'bolt',
      unlocked: txnCount >= 1,
      progress: ratio(txnCount, 1),
    },
    {
      id: 'saved-500',
      label: `${formatINR(500)} saved`,
      description: `Your balance grew by ${formatINR(500)}.`,
      icon: 'cash',
      unlocked: currentBalance >= 500,
      progress: ratio(currentBalance, 500),
    },
    {
      id: 'goal-25',
      label: '25% to target',
      description: 'A quarter of the way to a savings target.',
      icon: 'trending_up',
      unlocked: targetPercent >= 25,
      progress: ratio(targetPercent, 25),
    },
    {
      id: 'goal-50',
      label: '50% to target',
      description: 'Halfway to a savings target.',
      icon: 'speed',
      unlocked: targetPercent >= 50,
      progress: ratio(targetPercent, 50),
    },
    {
      id: 'goal-100',
      label: 'Target reached',
      description: 'Saved enough for a savings target.',
      icon: 'trophy',
      unlocked: targetPercent >= 100,
      progress: ratio(targetPercent, 100),
    },
    {
      id: 'streak-3',
      label: '3-day no-spend',
      description: 'Three days in a row without spending.',
      icon: 'fire',
      unlocked: noSpendStreak >= 3,
      progress: ratio(noSpendStreak, 3),
    },
    {
      id: 'under-budget',
      label: 'Under budget',
      description: 'Within your monthly budget.',
      icon: 'check_circle',
      unlocked: underBudget,
      progress: underBudget ? 1 : 0,
    },
    {
      id: 'promise-keeper',
      label: 'Day limit kept',
      description:
        keptCount > 0
          ? `Stayed within ${keptCount} day ${keptCount === 1 ? 'limit' : 'limits'}.`
          : 'Set a day limit in Calendar and stay within it.',
      icon: 'promise',
      unlocked: keptCount > 0,
      progress: ratio(keptCount, 1),
    },

    // --- 12 more badges ---
    {
      id: 'ten-entries',
      label: '10 entries',
      description: 'Added ten entries.',
      icon: 'checklist',
      unlocked: txnCount >= 10,
      progress: ratio(txnCount, 10),
    },
    {
      id: 'fifty-entries',
      label: '50 entries',
      description: 'Added fifty entries.',
      icon: 'box',
      unlocked: txnCount >= 50,
      progress: ratio(txnCount, 50),
    },
    {
      id: 'first-income',
      label: 'First income',
      description: 'Recorded your first income.',
      icon: 'login',
      unlocked: incomeCount >= 1,
      progress: ratio(incomeCount, 1),
    },
    {
      id: 'steady-earner',
      label: '5 income entries',
      description: 'Recorded income five times.',
      icon: 'cash',
      unlocked: incomeCount >= 5,
      progress: ratio(incomeCount, 5),
    },
    {
      id: 'ten-expenses',
      label: '10 expenses',
      description: 'Recorded ten expenses.',
      icon: 'receipt',
      unlocked: expenseCount >= 10,
      progress: ratio(expenseCount, 10),
    },
    {
      id: 'saved-2000',
      label: `${formatINR(2000)} saved`,
      description: `Your balance grew by ${formatINR(2000)}.`,
      icon: 'purse',
      unlocked: currentBalance >= 2000,
      progress: ratio(currentBalance, 2000),
    },
    {
      id: 'saved-5000',
      label: `${formatINR(5000)} saved`,
      description: `Your balance grew by ${formatINR(5000)}.`,
      icon: 'savings',
      unlocked: currentBalance >= 5000,
      progress: ratio(currentBalance, 5000),
    },
    {
      id: 'goal-75',
      label: '75% to target',
      description: 'Three-quarters of the way to a savings target.',
      icon: 'rocket',
      unlocked: targetPercent >= 75,
      progress: ratio(targetPercent, 75),
    },
    {
      id: 'goal-set',
      label: 'First target',
      description: 'Set your first savings target.',
      icon: 'flag',
      unlocked: hasTarget,
      progress: hasTarget ? 1 : 0,
    },
    {
      id: 'budget-set',
      label: 'Budget set',
      description: 'Set a monthly budget.',
      icon: 'bank',
      unlocked: budget.configured,
      progress: budget.configured ? 1 : 0,
    },
    {
      id: 'streak-7',
      label: '7-day no-spend',
      description: 'A full week without spending.',
      icon: 'fire',
      unlocked: noSpendStreak >= 7,
      progress: ratio(noSpendStreak, 7),
    },
    {
      id: 'promise-triple',
      label: '3 day limits kept',
      description: 'Stayed within three day limits.',
      icon: 'heart',
      unlocked: keptCount >= 3,
      progress: ratio(keptCount, 3),
    },
  ];
}
