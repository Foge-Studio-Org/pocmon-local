import { TRANSACTION_CATEGORIES } from '../types';
import type {
  BudgetSettings,
  BudgetStatus,
  CategoryBreakdownEntry,
  FinanceStats,
  GoalProgress,
  PlanPromise,
  PromiseResult,
  SavingsGoal,
  SavingsTarget,
  TargetPlan,
  Transaction,
} from '../types';
import { daysBetween, parseISODate, toISODate } from './format';

/** Newest-first: primary by date desc, secondary by createdAt desc. */
export function sortTransactions(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return b.createdAt - a.createdAt;
  });
}

export function sumBy(transactions: readonly Transaction[], type: 'in' | 'out'): number {
  return transactions.reduce((acc, t) => (t.type === type ? acc + t.amount : acc), 0);
}

export function totalIn(transactions: readonly Transaction[]): number {
  return sumBy(transactions, 'in');
}

export function totalOut(transactions: readonly Transaction[]): number {
  return sumBy(transactions, 'out');
}

export function currentBalance(transactions: readonly Transaction[]): number {
  return totalIn(transactions) - totalOut(transactions);
}

/** Expense totals per category, sorted high→low, with percentage share. */
export function categoryBreakdown(transactions: readonly Transaction[]): CategoryBreakdownEntry[] {
  const totals = new Map<string, number>();
  for (const category of TRANSACTION_CATEGORIES) totals.set(category, 0);

  let spentTotal = 0;
  for (const t of transactions) {
    if (t.type !== 'out') continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
    spentTotal += t.amount;
  }

  return TRANSACTION_CATEGORIES.map((category) => {
    const total = totals.get(category) ?? 0;
    return {
      category,
      total,
      percent: spentTotal > 0 ? (total / spentTotal) * 100 : 0,
    };
  })
    .filter((entry) => entry.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Days to save in up to and including `iso`. Today counts, as in the monthly budget: 1 on the day itself, below 1 once it has passed. */
function daysLeftUntil(iso: string, now: Date): number {
  const date = parseISODate(iso);
  return date ? daysBetween(now, date) + 1 : 0;
}

export function computeGoalProgress(
  goal: SavingsGoal | null,
  balance: number,
  now: Date = new Date(),
): GoalProgress {
  if (!goal) {
    return {
      configured: false,
      targetAmount: 0,
      targetDate: '',
      currentBalance: balance,
      percent: 0,
      remaining: 0,
      reached: false,
      daysRemaining: 0,
      overdue: false,
      dailyNeeded: 0,
    };
  }

  const remaining = Math.max(0, goal.targetAmount - balance);
  const reached = balance >= goal.targetAmount && goal.targetAmount > 0;
  const percent =
    goal.targetAmount > 0 ? Math.max(0, Math.min(100, (balance / goal.targetAmount) * 100)) : 0;

  const daysRemaining = daysLeftUntil(goal.targetDate, now);
  const overdue = !reached && daysRemaining < 1;
  const dailyNeeded =
    reached || daysRemaining <= 0 ? 0 : Math.ceil(remaining / daysRemaining);

  return {
    configured: true,
    targetAmount: goal.targetAmount,
    targetDate: goal.targetDate,
    currentBalance: balance,
    percent,
    remaining,
    reached,
    daysRemaining,
    overdue,
    dailyNeeded,
  };
}

/**
 * Work out a daily savings plan for each target, sharing the current balance
 * across them in due-date order (soonest deadline first). Allocating the
 * balance this way means a single rupee is only ever counted as "saved" toward
 * one target — fixing the double-count you'd get if every target claimed the
 * whole balance.
 */
export function computeTargetPlans(
  targets: readonly SavingsTarget[],
  balance: number,
  now: Date = new Date(),
): TargetPlan[] {
  // Fill soonest-due targets first; ties fall back to creation order.
  const ordered = [...targets].sort((a, b) => {
    if (a.targetDate !== b.targetDate) return a.targetDate < b.targetDate ? -1 : 1;
    return a.createdAt - b.createdAt;
  });

  let pool = Math.max(0, balance);
  const plans = ordered.map((target) => {
    const amount = Math.max(0, target.amount);
    const saved = Math.min(pool, amount);
    pool -= saved;

    const remaining = Math.max(0, amount - saved);
    const reached = amount > 0 && remaining === 0;
    const percent = amount > 0 ? Math.max(0, Math.min(100, (saved / amount) * 100)) : 0;

    const daysRemaining = daysLeftUntil(target.targetDate, now);
    const overdue = !reached && daysRemaining < 1;
    const dailyNeeded = reached || daysRemaining <= 0 ? 0 : Math.ceil(remaining / daysRemaining);

    return { target, saved, remaining, percent, reached, daysRemaining, overdue, dailyNeeded };
  });

  // Return in the user's original order (stable by createdAt) for a steady list.
  return plans.sort((a, b) => a.target.createdAt - b.target.createdAt);
}

/** Spending within the calendar month of `now`. */
export function spentThisMonth(transactions: readonly Transaction[], now: Date = new Date()): number {
  const year = now.getFullYear();
  const month = now.getMonth();
  return transactions.reduce((acc, t) => {
    if (t.type !== 'out') return acc;
    const d = parseISODate(t.date);
    if (!d) return acc;
    return d.getFullYear() === year && d.getMonth() === month ? acc + t.amount : acc;
  }, 0);
}

export function computeBudgetStatus(
  budget: BudgetSettings | null,
  transactions: readonly Transaction[],
  now: Date = new Date(),
): BudgetStatus {
  const spent = spentThisMonth(transactions, now);
  if (!budget || budget.monthlyLimit <= 0) {
    return {
      configured: false,
      monthlyLimit: 0,
      spentThisMonth: spent,
      percent: 0,
      remaining: 0,
      state: 'unset',
    };
  }

  const percent = (spent / budget.monthlyLimit) * 100;
  const state = percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'safe';

  return {
    configured: true,
    monthlyLimit: budget.monthlyLimit,
    spentThisMonth: spent,
    percent,
    remaining: budget.monthlyLimit - spent,
    state,
  };
}

/** Whether more was spent than received. Without any income on record the balance says nothing about the money someone has. */
export function isOverdrawn({ totalIn, currentBalance }: Pick<FinanceStats, 'totalIn' | 'currentBalance'>): boolean {
  return totalIn > 0 && Math.round(currentBalance * 100) < 0;
}

/** What can still be spent this month: what the budget has left, but never more than the balance if income is on record. */
export function leftToSpend({ budget, totalIn, currentBalance }: Pick<FinanceStats, 'budget' | 'totalIn' | 'currentBalance'>): number {
  return totalIn > 0 ? Math.min(budget.remaining, currentBalance) : budget.remaining;
}

/**
 * For each day from the first "Money Out" up to today, how many consecutive
 * days have passed without spending. A day with spending is 0.
 */
export function noSpendRuns(
  transactions: readonly Transaction[],
  now: Date = new Date(),
): Map<string, number> {
  const spendDates = new Set(transactions.filter((t) => t.type === 'out').map((t) => t.date));
  const runs = new Map<string, number>();
  const cursor = parseISODate([...spendDates].sort()[0] ?? '');
  if (!cursor) return runs;

  const today = toISODate(now);
  let run = 0;
  for (let iso = toISODate(cursor); iso <= today; iso = toISODate(cursor)) {
    run = spendDates.has(iso) ? 0 : run + 1;
    runs.set(iso, run);
    cursor.setDate(cursor.getDate() + 1);
  }
  return runs;
}

/** Consecutive days without spending, ending today. 0 if today has spending. */
export function noSpendStreak(transactions: readonly Transaction[], now: Date = new Date()): number {
  return noSpendRuns(transactions, now).get(toISODate(now)) ?? 0;
}

/** All transactions logged on a specific ISO date. */
export function transactionsOnDate(
  transactions: readonly Transaction[],
  iso: string,
): Transaction[] {
  return transactions.filter((t) => t.date === iso);
}

/** Total "Money out" logged on a specific ISO date. */
export function spentOnDate(transactions: readonly Transaction[], iso: string): number {
  return transactionsOnDate(transactions, iso).reduce(
    (acc, t) => (t.type === 'out' ? acc + t.amount : acc),
    0,
  );
}

/**
 * Score each keep-up promise. A promise is `pending` until its day is fully in
 * the past; then it is `kept` when actual spend ≤ limit, otherwise `broken`.
 * Results are returned most-recent-date first.
 */
export function evaluatePromises(
  promises: readonly PlanPromise[],
  transactions: readonly Transaction[],
  now: Date = new Date(),
): PromiseResult[] {
  const todayIso = toISODate(now);
  const list = Array.isArray(promises) ? promises : [];
  return [...list]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt))
    .map((promise) => {
      const actualSpent = spentOnDate(transactions, promise.date);
      const isPastDay = promise.date < todayIso;
      const status: PromiseResult['status'] = !isPastDay
        ? 'pending'
        : actualSpent <= promise.limit
          ? 'kept'
          : 'broken';
      return { promise, status, actualSpent };
    });
}

/** Days since the most recent transaction of any type (Infinity if none). */
export function daysSinceLastActivity(
  transactions: readonly Transaction[],
  now: Date = new Date(),
): number {
  let latest: Date | null = null;
  for (const t of transactions) {
    const d = parseISODate(t.date);
    if (!d) continue;
    if (!latest || d > latest) latest = d;
  }
  if (!latest) return Number.POSITIVE_INFINITY;
  return daysBetween(latest, now);
}
