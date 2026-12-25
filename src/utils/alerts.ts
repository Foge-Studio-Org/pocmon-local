import type {
  BudgetStatus,
  CategoryBreakdownEntry,
  GoalProgress,
  PromiseResult,
  SmartAlert,
  Transaction,
} from '../types';
import { formatDate, formatINR } from './format';
import { daysSinceLastActivity } from './stats';

const INACTIVITY_THRESHOLD_DAYS = 3;

interface AlertInputs {
  transactions: readonly Transaction[];
  topCategory: CategoryBreakdownEntry | null;
  totalOut: number;
  goal: GoalProgress;
  budget: BudgetStatus;
  /** Money spent beyond what was received, 0 if none. */
  overdrawnBy: number;
  promiseResults: readonly PromiseResult[];
  noSpendStreak: number;
  now?: Date;
}

/**
 * Recompute all smart alerts from the current ledger state.
 * Pure function — called via useMemo whenever data changes (F6).
 */
export function buildSmartAlerts(inputs: AlertInputs): SmartAlert[] {
  const {
    transactions,
    topCategory,
    totalOut,
    goal,
    budget,
    overdrawnBy,
    promiseResults,
    noSpendStreak,
    now = new Date(),
  } = inputs;
  const alerts: SmartAlert[] = [];

  // 1 — Category spending share.
  if (topCategory && totalOut > 0) {
    const pct = Math.round(topCategory.percent);
    alerts.push({
      id: 'category-share',
      tone: pct >= 50 ? 'warning' : 'info',
      icon: 'donut',
      title: 'Where your money goes',
      message: `${topCategory.category} is ${pct}% of your spending.`,
    });
  }

  // 2 — Date-based goal pacing.
  if (goal.configured) {
    if (goal.reached) {
      alerts.push({
        id: 'goal-pacing',
        tone: 'success',
        icon: 'trophy',
        title: 'Goal reached',
        message: `You've hit your ${formatINR(goal.targetAmount)} savings goal.`,
      });
    } else if (goal.overdue) {
      alerts.push({
        id: 'goal-pacing',
        tone: 'urgent',
        icon: 'calendar',
        title: 'Target date passed',
        message: `Your goal date has passed with ${formatINR(goal.remaining)} still to go. Update the date to keep going.`,
      });
    } else if (goal.daysRemaining > 0) {
      alerts.push({
        id: 'goal-pacing',
        tone: 'info',
        icon: 'savings',
        message: `Save ${formatINR(goal.dailyNeeded)} a day to reach your goal in ${goal.daysRemaining} ${goal.daysRemaining === 1 ? 'day' : 'days'}.`,
        title: 'Stay on pace',
      });
    }
  }

  // 3 — Inactivity detection.
  const idle = daysSinceLastActivity(transactions, now);
  if (Number.isFinite(idle) && idle >= INACTIVITY_THRESHOLD_DAYS) {
    alerts.push({
      id: 'inactivity',
      tone: 'warning',
      icon: 'bell',
      title: 'Log your recent spending',
      message: `It's been ${idle} days since your last entry. Add today's spends to keep your numbers accurate.`,
    });
  }

  // Keep-up promises — celebrate a kept one, flag a broken one.
  const broken = promiseResults.find((r) => r.status === 'broken');
  const kept = promiseResults.find((r) => r.status === 'kept');
  if (broken) {
    alerts.push({
      id: 'promise-broken',
      tone: 'urgent',
      icon: 'heart_broken',
      title: 'Over your day limit',
      message: `You spent ${formatINR(broken.actualSpent)} on ${formatDate(broken.promise.date)}. Your limit was ${formatINR(broken.promise.limit)}.`,
    });
  } else if (kept) {
    alerts.push({
      id: 'promise-kept',
      tone: 'success',
      icon: 'promise',
      title: 'Within your day limit',
      message: `You stayed within ${formatINR(kept.promise.limit)} on ${formatDate(kept.promise.date)}.`,
    });
  }

  // No-spend streak — celebrate a running streak of days with no spending.
  if (noSpendStreak >= 2) {
    alerts.push({
      id: 'streak',
      tone: 'success',
      icon: 'fire',
      title: 'No-spend streak',
      message: `${noSpendStreak} days in a row without spending.`,
    });
  }

  // Balance below zero, which a budget larger than the balance would not show.
  if (overdrawnBy > 0) {
    alerts.push({
      id: 'balance',
      tone: 'urgent',
      icon: 'warning',
      title: 'Balance below zero',
      message: `You've spent ${formatINR(overdrawnBy)} more than you've received. If you got money that isn't here yet, add it.`,
    });
  }

  // Bonus — budget threshold alert reinforces F7 budgeting.
  if (budget.configured) {
    if (budget.state === 'exceeded' && Math.round(budget.remaining * 100) >= 0) {
      alerts.push({
        id: 'budget',
        tone: 'warning',
        icon: 'warning',
        title: 'Budget used up',
        message: `You've spent all of your ${formatINR(budget.monthlyLimit)} limit for this month.`,
      });
    } else if (budget.state === 'exceeded') {
      alerts.push({
        id: 'budget',
        tone: 'urgent',
        icon: 'warning',
        title: 'Over budget',
        message: `You've spent ${formatINR(budget.spentThisMonth)} this month, ${formatINR(-budget.remaining)} over your ${formatINR(budget.monthlyLimit)} limit.`,
      });
    } else if (budget.state === 'warning') {
      alerts.push({
        id: 'budget',
        tone: 'warning',
        icon: 'history',
        title: 'Approaching your budget',
        message: `You're at ${Math.round(budget.percent)}% of your ${formatINR(budget.monthlyLimit)} monthly budget.`,
      });
    }
  }

  // Onboarding — a fresh ledger must never show zero alerts. Guarantee at least
  // two helpful, always-present prompts until the first entry is logged.
  if (transactions.length === 0) {
    alerts.unshift({
      id: 'onboarding-first-entry',
      tone: 'info',
      icon: 'add_circle',
      title: 'Add your first entry',
      message: 'Record something you received or spent to see your balance.',
    });
    if (!goal.configured) {
      alerts.push({
        id: 'onboarding-goal',
        tone: 'info',
        icon: 'savings',
        title: 'Set a savings goal',
        message: 'Pick a target amount and date to see your daily savings pace.',
      });
    }
    if (!budget.configured) {
      alerts.push({
        id: 'onboarding-budget',
        tone: 'info',
        icon: 'bank',
        title: 'Set a monthly budget',
        message: 'Add a monthly limit to track your spending against it.',
      });
    }
    // Belt-and-braces: if goal and budget are already set, still ensure ≥2.
    if (alerts.length < 2) {
      alerts.push({
        id: 'onboarding-explore',
        tone: 'info',
        icon: 'explore',
        title: 'Explore Pocmon',
        message: 'Use the calendar to set a spending limit for a future day.',
      });
    }
  }

  return alerts;
}
