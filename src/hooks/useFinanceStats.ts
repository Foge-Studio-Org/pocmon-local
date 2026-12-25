import { useEffect, useMemo, useState } from 'react';
import type {
  BudgetSettings,
  FinanceStats,
  PlanPromise,
  SavingsGoal,
  SavingsTarget,
  Transaction,
} from '../types';
import {
  categoryBreakdown,
  computeBudgetStatus,
  computeGoalProgress,
  computeTargetPlans,
  currentBalance,
  evaluatePromises,
  isOverdrawn,
  noSpendStreak,
  totalIn,
  totalOut,
} from '../utils/stats';
import { getActiveCurrency, todayISO } from '../utils/format';
import { buildSmartAlerts } from '../utils/alerts';
import { buildBadges, withoutOpening } from '../utils/badges';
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
  targets: SavingsTarget[],
): FinanceStats {
  // Baked-in currency strings (badges, alerts, coach tips) must refresh when the
  // user changes country, so the active currency is part of the memo's inputs.
  const activeCurrency = getActiveCurrency();
  // The figures also depend on the date, so render again when the day changes.
  const [, setDay] = useState(todayISO);
  useEffect(() => {
    const timer = setInterval(() => setDay(todayISO()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = todayISO();
  return useMemo(() => {
    const now = new Date();
    const promiseResults = evaluatePromises(promises, transactions, now);
    const tIn = totalIn(transactions);
    const tOut = totalOut(transactions);
    const balance = currentBalance(transactions);
    const overdrawn = isOverdrawn({ totalIn: tIn, currentBalance: balance });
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
      overdrawnBy: overdrawn ? -balance : 0,
      promiseResults,
      noSpendStreak: streak,
      now,
    });

    const earned = withoutOpening(transactions);
    const earnedBalance = currentBalance(earned);
    const badges = buildBadges({
      transactions: earned,
      currentBalance: earnedBalance,
      hasTarget: goalProgress.configured || targets.length > 0,
      targetPercent: Math.max(
        computeGoalProgress(goal, earnedBalance, now).percent,
        ...computeTargetPlans(targets, earnedBalance, now).map((p) => p.percent),
      ),
      budget: budgetStatus,
      overdrawn,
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
  }, [transactions, goal, budget, promises, targets, activeCurrency, today]);
}
