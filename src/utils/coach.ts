import type {
  CategoryBreakdownEntry,
  CoachTip,
  GoalProgress,
  Transaction,
} from '../types';
import { formatINR, parseISODate } from './format';

interface CoachInputs {
  transactions: readonly Transaction[];
  categoryBreakdown: CategoryBreakdownEntry[];
  totalOut: number;
  goal: GoalProgress;
  now?: Date;
}

/** Personalised, data-driven saving tips (F7 — Smart Money Coach). */
export function buildCoachTips(inputs: CoachInputs): CoachTip[] {
  const { transactions, categoryBreakdown, totalOut, goal, now = new Date() } = inputs;
  const tips: CoachTip[] = [];

  const spends = transactions.filter((t) => t.type === 'out');

  if (spends.length === 0) {
    tips.push({
      id: 'getting-started',
      icon: 'tips_and_updates',
      title: 'Start tracking',
      message: 'Log a few spends and your coach will spot patterns and savings for you.',
    });
    return tips;
  }

  // 1 — Biggest spending drain.
  const top = categoryBreakdown[0];
  if (top) {
    tips.push({
      id: 'top-drain',
      icon: 'water_drop',
      title: 'Your biggest drain',
      message: `${top.category} took ${formatINR(top.total)} (${Math.round(top.percent)}% of spending). Trimming it even 10% saves about ${formatINR(top.total * 0.1)}.`,
    });
  }

  // 2 — Weekday vs weekend habits.
  let weekendTotal = 0;
  let weekendDays = 0;
  let weekdayTotal = 0;
  let weekdayDays = 0;
  const weekendSeen = new Set<string>();
  const weekdaySeen = new Set<string>();
  for (const t of spends) {
    const d = parseISODate(t.date);
    if (!d) continue;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    if (isWeekend) {
      weekendTotal += t.amount;
      if (!weekendSeen.has(t.date)) {
        weekendSeen.add(t.date);
        weekendDays += 1;
      }
    } else {
      weekdayTotal += t.amount;
      if (!weekdaySeen.has(t.date)) {
        weekdaySeen.add(t.date);
        weekdayDays += 1;
      }
    }
  }
  const weekendAvg = weekendDays > 0 ? weekendTotal / weekendDays : 0;
  const weekdayAvg = weekdayDays > 0 ? weekdayTotal / weekdayDays : 0;
  if (weekendAvg > 0 && weekdayAvg > 0) {
    if (weekendAvg > weekdayAvg * 1.2) {
      tips.push({
        id: 'weekend',
        icon: 'weekend',
        title: 'Weekends cost more',
        message: `You spend ~${formatINR(weekendAvg)} a day on weekends vs ${formatINR(weekdayAvg)} on weekdays. Setting a weekend cap could help.`,
      });
    } else if (weekdayAvg > weekendAvg * 1.2) {
      tips.push({
        id: 'weekday',
        icon: 'school',
        title: 'Weekdays add up',
        message: `Weekday spending (~${formatINR(weekdayAvg)}/day) outpaces weekends (${formatINR(weekendAvg)}/day). Campus snacks and travel are usually the culprits.`,
      });
    }
  }

  // 3 — Daily savings gap toward the goal.
  if (goal.configured && !goal.reached && goal.daysRemaining > 0) {
    tips.push({
      id: 'savings-gap',
      icon: 'flag',
      title: 'Close the gap',
      message: `To reach your goal you need to net ${formatINR(goal.dailyNeeded)} a day. Skipping one ${top ? top.category.toLowerCase() : 'treat'} most days gets you most of the way.`,
    });
  }

  // 4 — Average daily burn overview.
  const dayCount = new Set(spends.map((t) => t.date)).size;
  if (dayCount > 0) {
    const perActiveDay = totalOut / dayCount;
    tips.push({
      id: 'daily-burn',
      icon: 'local_atm',
      title: 'Your daily burn',
      message: `On days you spend, it's about ${formatINR(perActiveDay)}. Picture that as ${Math.max(1, Math.round(perActiveDay / 50))} chai-sized choices a day.`,
    });
  }

  void now;
  return tips;
}
