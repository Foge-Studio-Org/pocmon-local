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
      icon: 'pie_chart',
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
        icon: 'emoji_events',
        title: 'Goal reached',
        message: `You've hit your ${formatINR(goal.targetAmount)} savings goal. Time to set a new one!`,
      });
    } else if (goal.overdue) {
      alerts.push({
        id: 'goal-pacing',
        tone: 'urgent',
        icon: 'event_busy',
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
      icon: 'notifications_active',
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
      title: 'Promise broken',
      message: `On ${formatDate(broken.promise.date)} you planned to spend under ${formatINR(broken.promise.limit)} but spent ${formatINR(broken.actualSpent)}. Set a fresh promise and bounce back.`,
    });
  } else if (kept) {
    alerts.push({
      id: 'promise-kept',
      tone: 'success',
      icon: 'handshake',
      title: 'Promise kept',
      message: `You stayed within your ${formatINR(kept.promise.limit)} plan on ${formatDate(kept.promise.date)} — badge earned!`,
    });
  }

  // No-spend streak — celebrate a running streak of days with no spending.
  if (noSpendStreak >= 2) {
    alerts.push({
      id: 'streak',
      tone: 'success',
      icon: 'local_fire_department',
      title: 'No-spend streak',
      message: `You're on a ${noSpendStreak}-day no-spend streak — keep it going!`,
    });
  }

  // Bonus — budget threshold alert reinforces F7 budgeting.
  if (budget.configured) {
    if (budget.state === 'exceeded') {
      alerts.push({
        id: 'budget',
        tone: 'urgent',
        icon: 'warning',
        title: 'Over budget',
        message: `You've spent ${formatINR(budget.spentThisMonth)} this month — ${formatINR(-budget.remaining)} over your ${formatINR(budget.monthlyLimit)} limit.`,
      });
    } else if (budget.state === 'warning') {
      alerts.push({
        id: 'budget',
        tone: 'warning',
        icon: 'running_with_errors',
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
      message: 'Log money in or out to start tracking — your charts, streaks and tips appear instantly.',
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
        icon: 'account_balance',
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
        message: 'Use the calendar to plan a keep-up promise and earn your first badge.',
      });
    }
  }

  return alerts;
}
