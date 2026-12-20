import type { Badge, BudgetStatus, GoalProgress, PromiseResult, Transaction } from '../types';
import { formatINR } from './format';

interface BadgeInputs {
  transactions: readonly Transaction[];
  currentBalance: number;
  goal: GoalProgress;
  budget: BudgetStatus;
  noSpendStreak: number;
  promiseResults: readonly PromiseResult[];
}

/** Fraction toward a threshold, clamped to 0..1. */
function ratio(value: number, target: number): number {
  if (target <= 0) return value > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, value / target));
}

/** Milestone badges unlocked directly from logged data (F7). */
export function buildBadges(inputs: BadgeInputs): Badge[] {
  const { transactions, currentBalance, goal, budget, noSpendStreak, promiseResults } = inputs;
  const keptCount = promiseResults.filter((r) => r.status === 'kept').length;
  const txnCount = transactions.length;
  const incomeCount = transactions.filter((t) => t.type === 'in').length;
  const expenseCount = transactions.filter((t) => t.type === 'out').length;
  const goalPercent = goal.configured ? goal.percent : 0;

  return [
    {
      id: 'first-entry',
      label: 'First entry',
      description: 'Logged your very first transaction.',
      icon: 'bolt',
      unlocked: txnCount >= 1,
      progress: ratio(txnCount, 1),
    },
    {
      id: 'saved-500',
      label: `${formatINR(500)} saved`,
      description: `Reached a positive balance of ${formatINR(500)}.`,
      icon: 'payments',
      unlocked: currentBalance >= 500,
      progress: ratio(currentBalance, 500),
    },
    {
      id: 'goal-25',
      label: '25% to goal',
      description: 'A quarter of the way to your savings goal.',
      icon: 'trending_up',
      unlocked: goal.configured && goalPercent >= 25,
      progress: ratio(goalPercent, 25),
    },
    {
      id: 'goal-50',
      label: 'Halfway there',
      description: 'Halfway to your savings goal.',
      icon: 'speed',
      unlocked: goal.configured && goalPercent >= 50,
      progress: ratio(goalPercent, 50),
    },
    {
      id: 'goal-100',
      label: 'Goal reached',
      description: 'Hit 100% of your savings goal.',
      icon: 'emoji_events',
      unlocked: goal.configured && goal.reached,
      progress: ratio(goalPercent, 100),
    },
    {
      id: 'streak-3',
      label: '3-day no-spend',
      description: 'Three days in a row with zero spending.',
      icon: 'local_fire_department',
      unlocked: noSpendStreak >= 3,
      progress: ratio(noSpendStreak, 3),
    },
    {
      id: 'under-budget',
      label: 'Under budget',
      description: 'Staying under your monthly budget.',
      icon: 'verified',
      unlocked: budget.configured && budget.state === 'safe' && budget.spentThisMonth > 0,
      progress: budget.configured && budget.state === 'safe' && budget.spentThisMonth > 0 ? 1 : 0,
    },
    {
      id: 'promise-keeper',
      label: 'Promise keeper',
      description:
        keptCount > 0
          ? `Kept ${keptCount} keep-up ${keptCount === 1 ? 'promise' : 'promises'}.`
          : 'Keep a calendar spending promise to unlock.',
      icon: 'handshake',
      unlocked: keptCount > 0,
      progress: ratio(keptCount, 1),
    },

    // --- 12 more badges ---
    {
      id: 'ten-entries',
      label: '10 entries',
      description: 'Logged ten transactions.',
      icon: 'checklist',
      unlocked: txnCount >= 10,
      progress: ratio(txnCount, 10),
    },
    {
      id: 'fifty-entries',
      label: 'Power logger',
      description: 'Logged fifty transactions.',
      icon: 'inventory_2',
      unlocked: txnCount >= 50,
      progress: ratio(txnCount, 50),
    },
    {
      id: 'first-income',
      label: 'First income',
      description: 'Recorded your first money-in entry.',
      icon: 'input',
      unlocked: incomeCount >= 1,
      progress: ratio(incomeCount, 1),
    },
    {
      id: 'steady-earner',
      label: 'Steady earner',
      description: 'Recorded five money-in entries.',
      icon: 'paid',
      unlocked: incomeCount >= 5,
      progress: ratio(incomeCount, 5),
    },
    {
      id: 'ten-expenses',
      label: 'Spend tracker',
      description: 'Logged ten money-out entries.',
      icon: 'receipt_long',
      unlocked: expenseCount >= 10,
      progress: ratio(expenseCount, 10),
    },
    {
      id: 'saved-2000',
      label: `${formatINR(2000)} saved`,
      description: `Reached a positive balance of ${formatINR(2000)}.`,
      icon: 'account_balance_wallet',
      unlocked: currentBalance >= 2000,
      progress: ratio(currentBalance, 2000),
    },
    {
      id: 'saved-5000',
      label: `${formatINR(5000)} saved`,
      description: `Reached a positive balance of ${formatINR(5000)}.`,
      icon: 'savings',
      unlocked: currentBalance >= 5000,
      progress: ratio(currentBalance, 5000),
    },
    {
      id: 'goal-75',
      label: '75% to goal',
      description: 'Three-quarters of the way to your savings goal.',
      icon: 'rocket_launch',
      unlocked: goal.configured && goalPercent >= 75,
      progress: ratio(goalPercent, 75),
    },
    {
      id: 'goal-set',
      label: 'Goal set',
      description: 'Set up a savings goal.',
      icon: 'flag',
      unlocked: goal.configured,
      progress: goal.configured ? 1 : 0,
    },
    {
      id: 'budget-set',
      label: 'Budget set',
      description: 'Set up a monthly budget.',
      icon: 'account_balance',
      unlocked: budget.configured,
      progress: budget.configured ? 1 : 0,
    },
    {
      id: 'streak-7',
      label: '7-day no-spend',
      description: 'A full week with zero spending.',
      icon: 'whatshot',
      unlocked: noSpendStreak >= 7,
      progress: ratio(noSpendStreak, 7),
    },
    {
      id: 'promise-triple',
      label: 'Triple promise',
      description: 'Kept three keep-up promises.',
      icon: 'volunteer_activism',
      unlocked: keptCount >= 3,
      progress: ratio(keptCount, 3),
    },
  ];
}
