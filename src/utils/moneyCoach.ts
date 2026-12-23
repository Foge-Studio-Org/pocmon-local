import type { FinanceStats, SavingsTarget, Transaction } from '../types';
import { computeTargetPlans } from './stats';
import { formatDate, formatINR, parseISODate } from './format';

export interface LocalCoachContext {
  transactions: readonly Transaction[];
  stats: FinanceStats;
  targets: readonly SavingsTarget[];
  now?: Date;
}

export const COACH_SUGGESTIONS = [
  'What is my current balance?',
  'How much did I spend this month?',
  'Am I within my budget?',
  'Where did I spend the most?',
  'Show my spending by category',
  'What was my biggest expense?',
  'How much did I spend this week?',
  'Compare my income and spending',
  'How much do I spend per day?',
  'How is my savings goal going?',
  'How much should I save each day?',
  'How are my savings targets going?',
  'What is my no-spend streak?',
  'Do you have any tips for me?',
  'Show my recent transactions',
  'How does my weekend spending compare?',
] as const;

function isoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sumAmount(transactions: readonly Transaction[]): number {
  return transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
}

function categoryTotals(transactions: readonly Transaction[]): Array<[string, number]> {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== 'out') continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}

function monthlyTransactions(transactions: readonly Transaction[], now: Date): Transaction[] {
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return transactions.filter((transaction) => transaction.date.startsWith(`${month}-`));
}

function weeklyTransactions(transactions: readonly Transaction[], now: Date): Transaction[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const startIso = isoDate(start);
  const endIso = isoDate(now);
  return transactions.filter(
    (transaction) => transaction.date >= startIso && transaction.date <= endIso,
  );
}

function spendByType(transactions: readonly Transaction[], type: 'in' | 'out'): Transaction[] {
  return transactions.filter((transaction) => transaction.type === type);
}

function answerNoData(): string {
  return "I don't have any transactions to analyze yet. Add a few income or expense entries, then ask me again.";
}

/** Answer supported money questions using only this user's locally stored data. */
export function answerLocalCoachQuestion(
  question: string,
  context: LocalCoachContext,
): string {
  const { transactions, stats, targets, now = new Date() } = context;
  const normalized = question
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const expenses = spendByType(transactions, 'out');
  const monthTransactions = monthlyTransactions(transactions, now);
  const monthExpenses = spendByType(monthTransactions, 'out');
  const monthIncomes = spendByType(monthTransactions, 'in');
  const monthSpent = sumAmount(monthExpenses);
  const monthIncome = sumAmount(monthIncomes);

  if (!normalized) return 'Ask me about your balance, spending, budget, savings goals, or streak.';

  if (/\b(help|what can you|what should i ask|questions can i ask)\b/.test(normalized)) {
    return 'I can analyze your balance, income and spending, monthly budget, categories, biggest purchases, savings goals, daily targets, recent entries, and no-spend streak. Try one of the suggested questions or type your own.';
  }

  if (/\b(streak|no spend|no spend days)\b/.test(normalized)) {
    return stats.noSpendStreak > 0
      ? `Your current no-spend streak is ${stats.noSpendStreak} ${stats.noSpendStreak === 1 ? 'day' : 'days'}. It counts consecutive days with no logged expenses.`
      : 'Your current no-spend streak is 0 days. Log a day without expenses to start building one.';
  }

  if (/\b(budget|limit|left to spend|overspend|over budget)\b/.test(normalized)) {
    if (!stats.budget.configured) {
      return `You have spent ${formatINR(stats.budget.spentThisMonth)} this month, but there is no monthly budget set yet. Set one in Budgets and I can track how much remains.`;
    }
    const remaining = stats.budget.remaining;
    const status = remaining >= 0
      ? `${formatINR(remaining)} remains.`
      : `You are ${formatINR(-remaining)} over the limit.`;
    return `This month's budget is ${formatINR(stats.budget.monthlyLimit)}. You've spent ${formatINR(stats.budget.spentThisMonth)} (${Math.round(stats.budget.percent)}%). ${status}`;
  }

  if (/\b(targets|target plan|saving targets)\b/.test(normalized)) {
    if (targets.length === 0) return 'You have no named savings targets yet. Add one in Budgets and I can work out its daily savings pace.';
    const plans = computeTargetPlans(targets, stats.currentBalance, now);
    return plans
      .map((plan) => {
        if (plan.reached) return `${plan.target.label}: reached (${formatINR(plan.target.amount)}).`;
        if (plan.overdue) return `${plan.target.label}: ${formatINR(plan.remaining)} left; its target date has passed.`;
        return `${plan.target.label}: ${formatINR(plan.saved)} of ${formatINR(plan.target.amount)} saved; set aside ${formatINR(plan.dailyNeeded)}/day.`;
      })
      .join('\n');
  }

  if (/\b(goal|save each day|save per day|daily savings|how much should i save)\b/.test(normalized)) {
    if (!stats.goal.configured) {
      return `Your current balance is ${formatINR(stats.currentBalance)}. You haven't set a savings goal yet; add one on Overview to get a daily savings plan.`;
    }
    if (stats.goal.reached) {
      return `You've reached your savings goal of ${formatINR(stats.goal.targetAmount)}. Your current balance is ${formatINR(stats.goal.currentBalance)}.`;
    }
    if (stats.goal.overdue) {
      return `Your goal is ${formatINR(stats.goal.remaining)} away, and its target date has passed. Update the date in Overview to get a new daily plan.`;
    }
    return `You've saved ${formatINR(stats.goal.currentBalance)} toward ${formatINR(stats.goal.targetAmount)} (${Math.round(stats.goal.percent)}%). That's ${formatINR(stats.goal.remaining)} to go; aim for ${formatINR(stats.goal.dailyNeeded)} per day until ${formatDate(stats.goal.targetDate)}.`;
  }

  if (/\b(tip|tips|advice|cut back|reduce|save money|where can i save)\b/.test(normalized)) {
    const top = categoryTotals(expenses)[0];
    if (!top) return answerNoData();
    const savings = top[1] * 0.1;
    const extra = stats.coachTips.slice(0, 2).map((tip) => tip.message).join(' ');
    return `Your largest expense category is ${top[0]} at ${formatINR(top[1])}. Reducing it by 10% would keep about ${formatINR(savings)} in your balance.${extra ? ` ${extra}` : ''}`;
  }

  if (/\b(recent|latest|last transactions|transactions list|what did i buy)\b/.test(normalized)) {
    if (transactions.length === 0) return answerNoData();
    const recent = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 5);
    return `Here are your ${recent.length} most recent entries:\n${recent
      .map((transaction) => {
        const direction = transaction.type === 'out' ? 'Spent' : 'Received';
        return `• ${direction} ${formatINR(transaction.amount)} · ${transaction.note || transaction.category} · ${formatDate(transaction.date)}`;
      })
      .join('\n')}`;
  }

  if (/\b(where did i spend (the )?most|top spending category|biggest spending category)\b/.test(normalized)) {
    const top = categoryTotals(expenses)[0];
    if (!top) return answerNoData();
    return `${top[0]} is your biggest spending category at ${formatINR(top[1])}, or ${Math.round((top[1] / sumAmount(expenses)) * 100)}% of your logged expenses.`;
  }

  if (/\b(biggest|largest|most expensive|highest expense|top purchase)\b/.test(normalized)) {
    const biggest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
    if (!biggest) return answerNoData();
    return `Your biggest logged expense is ${formatINR(biggest.amount)} for ${biggest.note || biggest.category} (${biggest.category}) on ${formatDate(biggest.date)}.`;
  }

  if (/\b(category|categories|breakdown|where did i spend|spending by)\b/.test(normalized)) {
    const totals = categoryTotals(expenses);
    const total = sumAmount(expenses);
    if (totals.length === 0) return answerNoData();
    return `Your spending by category:\n${totals
      .map(([category, amount]) => `${category}: ${formatINR(amount)} (${Math.round((amount / total) * 100)}%)`)
      .join('\n')}`;
  }

  const category = ['food', 'travel', 'stationery', 'entertainment', 'other'].find((name) =>
    normalized.includes(name),
  );
  if (category) {
    const matches = expenses.filter((transaction) => transaction.category.toLowerCase() === category);
    const total = sumAmount(matches);
    const share = sumAmount(expenses) > 0 ? Math.round((total / sumAmount(expenses)) * 100) : 0;
    return matches.length > 0
      ? `You've logged ${formatINR(total)} for ${matches[0].category} across ${matches.length} ${matches.length === 1 ? 'expense' : 'expenses'} (${share}% of your spending).`
      : `You have no logged ${category} expenses yet.`;
  }

  if (/\b(week|last 7 days|past 7 days)\b/.test(normalized)) {
    const weekSpent = sumAmount(spendByType(weeklyTransactions(transactions, now), 'out'));
    return `You've spent ${formatINR(weekSpent)} in the last 7 days (including today).`;
  }

  if (/\b(weekend|weekday)\b/.test(normalized)) {
    const byDay = { weekend: { total: 0, dates: new Set<string>() }, weekday: { total: 0, dates: new Set<string>() } };
    for (const transaction of expenses) {
      const date = parseISODate(transaction.date);
      if (!date) continue;
      const key = date.getDay() === 0 || date.getDay() === 6 ? 'weekend' : 'weekday';
      byDay[key].total += transaction.amount;
      byDay[key].dates.add(transaction.date);
    }
    const average = (group: { total: number; dates: Set<string> }): number =>
      group.dates.size > 0 ? group.total / group.dates.size : 0;
    return `Average spending per active day: weekends ${formatINR(average(byDay.weekend))} across ${byDay.weekend.dates.size} days; weekdays ${formatINR(average(byDay.weekday))} across ${byDay.weekday.dates.size} days.`;
  }

  if (/\b(income|earned|received|cash flow|compare|savings rate|saved this month)\b/.test(normalized)) {
    const net = monthIncome - monthSpent;
    const rate = monthIncome > 0 ? Math.round((net / monthIncome) * 100) : null;
    return `This month you've received ${formatINR(monthIncome)} and spent ${formatINR(monthSpent)}. Your net is ${net >= 0 ? 'up' : 'down'} ${formatINR(Math.abs(net))}${rate === null ? '.' : ` (${rate}% of income).`}`;
  }

  if (/\b(day|daily|average|per day)\b/.test(normalized)) {
    const dates = new Set(monthExpenses.map((transaction) => transaction.date));
    const average = dates.size > 0 ? monthSpent / dates.size : 0;
    return `You've spent ${formatINR(monthSpent)} this month across ${dates.size} days with expenses, averaging ${formatINR(average)} per active spending day.`;
  }

  if (/\b(month|this month|monthly|spent|spending)\b/.test(normalized)) {
    return `You've spent ${formatINR(monthSpent)} this month across ${monthExpenses.length} expenses.`;
  }

  if (/\b(balance|available|how much money|how much do i have)\b/.test(normalized)) {
    return `Your current balance is ${formatINR(stats.currentBalance)}. That's based on ${formatINR(stats.totalIn)} received and ${formatINR(stats.totalOut)} spent across your logged transactions.`;
  }

  if (transactions.length === 0) return answerNoData();
  return 'I can answer questions about your balance, spending, budget, categories, savings goals, targets, and streak. Try a suggested question, or ask me about a specific category such as Food or Travel.';
}
