import { useMemo } from 'react';
import type {
  BudgetSettings,
  FinanceStats,
  PlanPromise,
  SavingsGoal,
  Transaction,
} from '../types';
import {
  categoryBreakdown,
  computeBudgetStatus,
  computeGoalProgress,
  currentBalance,
  evaluatePromises,
  noSpendStreak,
  totalIn,
  totalOut,
} from '../utils/stats';
import { getActiveCurrency } from '../utils/format';
import { buildSmartAlerts } from '../utils/alerts';
import { buildBadges } from '../utils/badges';
import { buildCoachTips } from '../utils/coach';

/**
 * Single source of derived finance metrics. Recomputes via useMemo whenever
 * transactions, goal or budget change — satisfying the F3/F6 requirement that
 * every add/edit/delete immediately refreshes totals, charts, alerts, streaks
 * and badges.
 */
export function useFinanceStats(
  transactions: Transaction[],
  goal: SavingsGoal | null,
  budget: BudgetSettings | null,
  promises: PlanPromise[],
): FinanceStats {
  // Baked-in currency strings (badges, alerts, coach tips) must refresh when the
  // user changes country, so the active currency is part of the memo's inputs.
  const activeCurrency = getActiveCurrency();
  return useMemo(() => {
    const now = new Date();
    const promiseResults = evaluatePromises(promises, transactions, now);
    const tIn = totalIn(transactions);
    const tOut = totalOut(transactions);
    const balance = currentBalance(transactions);
    const breakdown = categoryBreakdown(transactions);
    const topCategory = breakdown.length > 0 ? breakdown[0] : null;
    const goalProgress = computeGoalProgress(goal, balance, now);
    const budgetStatus = computeBudgetStatus(budget, transactions, now);
    const streak = noSpendStreak(transactions, now);

    const alerts = buildSmartAlerts({
      transactions,
      topCategory,
      totalOut: tOut,
      goal: goalProgress,
      budget: budgetStatus,
      promiseResults,
      noSpendStreak: streak,
      now,
    });

    const badges = buildBadges({
      transactions,
      currentBalance: balance,
      goal: goalProgress,
      budget: budgetStatus,
      noSpendStreak: streak,
      promiseResults,
    });

    const coachTips = buildCoachTips({
      transactions,
      categoryBreakdown: breakdown,
      totalOut: tOut,
      goal: goalProgress,
      now,
    });

    return {
      totalIn: tIn,
      totalOut: tOut,
      currentBalance: balance,
      transactionCount: transactions.length,
      categoryBreakdown: breakdown,
      topCategory,
      goal: goalProgress,
      budget: budgetStatus,
      noSpendStreak: streak,
      alerts,
      badges,
      coachTips,
      promiseResults,
    };
  }, [transactions, goal, budget, promises, activeCurrency]);
}
