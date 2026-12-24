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
      icon: 'bulb',
      title: 'No expenses yet',
      message: 'Add a few expenses to see where your money goes.',
    });
    return tips;
  }

  // 1 — Biggest spending drain.
  const top = categoryBreakdown[0];
  if (top) {
    tips.push({
      id: 'top-drain',
      icon: 'drop',
      title: 'Largest category',
      message: `${top.category} is ${formatINR(top.total)}, or ${Math.round(top.percent)}% of your spending. Spending 10% less on it would save about ${formatINR(top.total * 0.1)}.`,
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
        icon: 'ticket',
        title: 'Weekend spending',
        message: `You spend about ${formatINR(weekendAvg)} a day on weekends and ${formatINR(weekdayAvg)} on weekdays. A day limit in Calendar could help.`,
      });
    } else if (weekdayAvg > weekendAvg * 1.2) {
      tips.push({
        id: 'weekday',
        icon: 'school',
        title: 'Weekday spending',
        message: `You spend about ${formatINR(weekdayAvg)} a day on weekdays and ${formatINR(weekendAvg)} on weekends.`,
      });
    }
  }

  // 3 — Daily savings gap toward the goal.
  if (goal.configured && !goal.reached && goal.daysRemaining > 0) {
    tips.push({
      id: 'savings-gap',
      icon: 'flag',
      title: 'Savings goal',
      message: `To reach your goal on time, save ${formatINR(goal.dailyNeeded)} a day.`,
    });
  }

  // 4 — Average daily burn overview.
  const dayCount = new Set(spends.map((t) => t.date)).size;
  if (dayCount > 0) {
    const perActiveDay = totalOut / dayCount;
    tips.push({
      id: 'daily-burn',
      icon: 'cash',
      title: 'Average spending day',
      message: `On days when you spend, the average is ${formatINR(perActiveDay)}.`,
    });
  }

  void now;
  return tips;
}
