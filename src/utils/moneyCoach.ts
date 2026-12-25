import type { FinanceStats, SavingsTarget, Transaction, TransactionCategory, TransactionType } from '../types';
import { computeTargetPlans, leftToSpend, noSpendRuns } from './stats';
import { daysBetween, formatDate, formatINR, formatMonthYear, parseISODate, toISODate } from './format';

export interface LocalCoachContext {
  transactions: readonly Transaction[];
  stats: FinanceStats;
  targets: readonly SavingsTarget[];
  now?: Date;
}

/** Suggested questions, grouped by topic. Every one is answered by answerLocalCoachQuestion. */
export const COACH_SUGGESTION_GROUPS = [
  {
    topic: 'Overview',
    questions: [
      'How am I doing?',
      'What is my current balance?',
      'How much money do I have left?',
      'Any alerts I should know about?',
      'Compare my income and spending',
      'What is my savings rate this month?',
      'How much have I saved in total?',
      'When did I start tracking?',
    ],
  },
  {
    topic: 'Spending',
    questions: [
      'How much did I spend today?',
      'How much did I spend yesterday?',
      'How much did I spend this week?',
      'How much did I spend last week?',
      'How much did I spend this month?',
      'How much did I spend last month?',
      'How much did I spend in the last 30 days?',
      'How much did I spend this year?',
      'How much have I spent in total?',
      'How much do I spend per day?',
      'How much do I spend per month?',
      'Am I spending more than last month?',
      'Show my spending month by month',
      'Which day did I spend the most?',
      'Which day of the week do I spend most?',
      'How does my weekend spending compare?',
    ],
  },
  {
    topic: 'Categories',
    questions: [
      'Show my spending by category',
      'Where did I spend the most?',
      'Which category do I spend the least on?',
      'What do I spend on most often?',
      'How much did I spend on food this month?',
      'How much did I spend on travel last month?',
      'How much did I spend on entertainment this year?',
      'How much have I spent on stationery?',
      'Show my category breakdown for last month',
    ],
  },
  {
    topic: 'Income',
    questions: [
      'How much did I receive this month?',
      'How much did I earn last month?',
      'How much pocket money did I get this year?',
      'How much have I earned from part time work?',
      'Where does my money come from?',
      'What was my biggest income?',
      'When did I last receive money?',
    ],
  },
  {
    topic: 'Budget',
    questions: [
      'Am I within my budget?',
      'How much can I spend per day?',
      'Will I go over budget this month?',
      'How much will I spend by the end of the month?',
      'Can I afford 500?',
      'How many days are left in the month?',
      'Am I spending too much?',
    ],
  },
  {
    topic: 'Goals',
    questions: [
      'How much should I save each day?',
      'How are my savings targets going?',
      'When will I reach my goal?',
      'When will I reach my targets?',
      'What is my no-spend streak?',
      'What is my longest no-spend streak?',
      'How are my keep-up promises going?',
      'Which badges have I unlocked?',
    ],
  },
  {
    topic: 'History',
    questions: [
      'Show my recent transactions',
      'What was my last expense?',
      'How long since I last spent money?',
      'What was my biggest expense?',
      'What was my biggest expense this month?',
      'What was my smallest expense?',
      'What is my average expense?',
      'How many expenses did I log this month?',
      'How many transactions do I have?',
      'Where could I spend less?',
    ],
  },
] as const;

export const COACH_SUGGESTIONS: readonly string[] = COACH_SUGGESTION_GROUPS.flatMap((group) => group.questions);

interface Period {
  /** Phrase that reads after a verb, e.g. "this month", "in November 2026". */
  label: string;
  start: string;
  end: string;
}

const ALL_TIME_START = '0000-01-01';
const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const CATEGORY_WORDS: ReadonlyArray<[TransactionCategory, TransactionType | null, RegExp]> = [
  ['Food', 'out', /\b(food|eat|eating|snacks?|meals?|canteen|restaurants?)\b/],
  ['Travel', 'out', /\b(travel|travelling|traveling|transport|transportation|commute|commuting|bus|auto|cab|taxi|metro|train|fuel|petrol)\b/],
  ['Stationery', 'out', /\b(stationery|stationary|books?|pens?|supplies|notebooks?)\b/],
  ['Entertainment', 'out', /\b(entertainment|movies?|films?|games?|gaming|fun|streaming|outings?)\b/],
  ['Pocket Money', 'in', /\b(pocket money|allowance)\b/],
  ['Part Time Work', 'in', /\b(part time|job|jobs|salary|wages?|freelance|freelancing)\b/],
  ['Other', null, /\bother\b/],
];

/** Words after "on"/"for" that are not things someone bought. */
const NOT_AN_ITEM = new Set([
  'a', 'an', 'the', 'my', 'me', 'it', 'that', 'this', 'last', 'each', 'per', 'every', 'average', 'day', 'days',
  'week', 'weeks', 'month', 'months', 'year', 'years', 'today', 'yesterday', 'total', 'everything', 'stuff',
  'things', 'money', 'purchases', 'expenses', 'spending', 'all', 'rest', 'now', 'sure', 'time', 'weekend',
  'weekends', 'weekdays', 'what', 'which', 'most', 'least', 'myself', 'how', 'and', 'in', 'so',
]);

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sumAmount(transactions: readonly Transaction[]): number {
  return transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
}

function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function categoryTotals(transactions: readonly Transaction[], type: TransactionType = 'out'): Array<[string, number]> {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== type) continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}

function spendByType(transactions: readonly Transaction[], type: TransactionType): Transaction[] {
  return transactions.filter((transaction) => transaction.type === type);
}

function inPeriod(transactions: readonly Transaction[], period: Period): Transaction[] {
  return transactions.filter((transaction) => transaction.date >= period.start && transaction.date <= period.end);
}

function newestFirst(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

function describe(transaction: Transaction): string {
  return transaction.note || transaction.category;
}

function answerNoData(): string {
  return 'There are no entries to answer from yet. Add what you have received and spent, then ask again.';
}

function monthPeriod(year: number, month: number, label: string): Period {
  return { label, start: toISODate(new Date(year, month, 1)), end: toISODate(new Date(year, month + 1, 0)) };
}

/** The time span a question names, or null when it names none. */
function parsePeriod(question: string, now: Date): Period | null {
  // "day of the week" names no period.
  const q = question.replace(/\bdays? of (the )?week\b/g, ' ');
  const day = (offset: number): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const span = (label: string, start: Date, end: Date): Period => ({ label, start: toISODate(start), end: toISODate(end) });
  const year = now.getFullYear();
  const month = now.getMonth();

  if (/\btoday\b/.test(q)) return span('today', day(0), day(0));
  if (/\byesterday\b/.test(q)) return span('yesterday', day(-1), day(-1));

  const lastN = /\b(?:last|past|previous)\s+(\d{1,3})\s+(day|week|month|year)s?\b/.exec(q);
  if (lastN) {
    const n = Math.max(1, Number(lastN[1]));
    const unit = lastN[2];
    const start =
      unit === 'day' ? day(-(n - 1))
        : unit === 'week' ? day(-(n * 7 - 1))
          : unit === 'month' ? new Date(year, month - n, now.getDate() + 1)
            : new Date(year - n, month, now.getDate() + 1);
    return span(`in the last ${plural(n, unit)}`, start, day(0));
  }

  if (/\b(last|previous) week\b/.test(q)) {
    const sinceMonday = (now.getDay() + 6) % 7;
    return span('last week', day(-sinceMonday - 7), day(-sinceMonday - 1));
  }
  if (/\b(this week|week|weekly)\b/.test(q)) return span('in the last 7 days (including today)', day(-6), day(0));
  if (/\b(last|previous) month\b/.test(q)) {
    const start = new Date(year, month - 1, 1);
    return monthPeriod(start.getFullYear(), start.getMonth(), `in ${formatMonthYear(start)}`);
  }
  if (/\b(this|current) month\b|\bmonth\b|\bmonthly\b/.test(q)) return span('this month', new Date(year, month, 1), day(0));
  if (/\b(last|previous) year\b/.test(q)) return { label: `in ${year - 1}`, start: `${year - 1}-01-01`, end: `${year - 1}-12-31` };
  if (/\b(this|current) year\b|\byear\b/.test(q)) return span('this year', new Date(year, 0, 1), day(0));

  const explicitYear = /\b(20\d{2})\b/.exec(q);
  for (let index = 0; index < MONTH_NAMES.length; index += 1) {
    const name = MONTH_NAMES[index];
    // "may" is also an ordinary word, so it needs a preposition or a year next to it.
    const pattern = name === 'may'
      ? /\b(in|during|for|of|since) may\b|\bmay 20\d{2}\b/
      : new RegExp(`\\b(${name}|${name.slice(0, 3)}${name === 'september' ? '|sept' : ''})\\b`);
    if (!pattern.test(q)) continue;
    const forYear = explicitYear ? Number(explicitYear[1]) : index > month ? year - 1 : year;
    return monthPeriod(forYear, index, `in ${formatMonthYear(new Date(forYear, index, 1))}`);
  }
  if (explicitYear) {
    const y = Number(explicitYear[1]);
    return { label: `in ${y}`, start: `${y}-01-01`, end: `${y}-12-31` };
  }
  if (/\b(all time|ever|in total|total|overall|so far|altogether|since i started|lifetime)\b/.test(q)) {
    return { label: 'in total', start: ALL_TIME_START, end: '9999-12-31' };
  }
  return null;
}

function parseCategory(q: string): [TransactionCategory, TransactionType | null] | null {
  const found = CATEGORY_WORDS.find(([, , pattern]) => pattern.test(q));
  return found ? [found[0], found[1]] : null;
}

/** An amount of money in the raw question: "500", "1,500", "₹2.5k". */
function parseAmount(raw: string): number | null {
  const match = /(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(raw);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, '')) * (match[2] ? 1000 : 1);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Average change in balance per day over the last 90 days (or since the first entry). */
function dailyNetPace(transactions: readonly Transaction[], now: Date): { pace: number; days: number } {
  const first = [...transactions].map((t) => t.date).sort()[0];
  const firstDate = first ? parseISODate(first) : null;
  const days = firstDate ? Math.min(90, Math.max(1, daysBetween(firstDate, now) + 1)) : 1;
  const start = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
  const recent = transactions.filter((t) => t.date >= start && t.date <= toISODate(now));
  const net = sumAmount(spendByType(recent, 'in')) - sumAmount(spendByType(recent, 'out'));
  return { pace: net / days, days };
}

function dateAfter(now: Date, days: number): string {
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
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
  const today = toISODate(now);
  const thisMonth: Period = { label: 'this month', start: toISODate(new Date(now.getFullYear(), now.getMonth(), 1)), end: today };
  const allTime: Period = { label: 'in total', start: ALL_TIME_START, end: '9999-12-31' };
  const period = parsePeriod(normalized, now);
  const category = parseCategory(normalized);
  const expenses = spendByType(transactions, 'out');
  const monthTransactions = inPeriod(transactions, thisMonth);
  const monthExpenses = spendByType(monthTransactions, 'out');
  const monthSpent = sumAmount(monthExpenses);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeftInMonth = daysInMonth - now.getDate() + 1;
  const suffix = (p: Period | null): string => (p ? ` ${p.label}` : '');
  const itemMatch = category ? null : /\b(?:on|for|buy|bought|buying)\s+(?:a |an |the |my |some )?([a-z][a-z]{2,})\b/.exec(normalized);
  const item = itemMatch && !NOT_AN_ITEM.has(itemMatch[1]) && !MONTH_NAMES.includes(itemMatch[1])
    ? itemMatch[1].replace(/s$/, '')
    : null;
  const mentionsItem = (t: Transaction): boolean => item !== null && (t.note ?? '').toLowerCase().includes(item);

  if (!normalized) return 'Ask about your balance, spending, budget, savings targets or streak.';

  if (/^(hi|hello|hey|hii+|yo|good (morning|afternoon|evening))\b/.test(normalized) && normalized.split(' ').length <= 4) {
    return 'Hi! Ask me about your balance, spending, budget, income, savings targets or streak. Try "How am I doing?"';
  }
  if (/^(thanks|thank you|thx|ty|cheers|great|cool|ok|okay|nice|awesome)\b/.test(normalized) && normalized.split(' ').length <= 4) {
    return 'Any time. Ask another question whenever you like.';
  }

  if (/\b(help|what can you|what should i ask|questions can i ask|what can i ask)\b/.test(normalized)) {
    return 'You can ask about:\n'
      + '• Balance and an overview: "How am I doing?"\n'
      + '• Spending for any period: today, yesterday, this or last week, this or last month, a named month, the last 30 days, this year or in total\n'
      + '• Categories: "How much did I spend on food in November?"\n'
      + '• Things you bought, from your notes: "How much did I spend on pizza?"\n'
      + '• Income: pocket money, part time work, where your money comes from\n'
      + '• Budget: what is left, how much you can spend per day, whether you will go over, "Can I afford 500?"\n'
      + '• Goals: daily savings, targets, when you will reach them\n'
      + '• Habits: no-spend streak, keep-up promises, badges, your busiest spending days, month by month trends';
  }

  // ── Streaks, promises, badges ────────────────────────────────────────────
  if (/\b(longest|best|record|biggest|highest|max|maximum)\b.*\b(streak|no spend)\b/.test(normalized)) {
    const longest = Math.max(0, ...noSpendRuns(transactions, now).values());
    if (longest === 0) return 'You have no no-spend days yet. A streak starts on the first day without an expense.';
    return `Your longest no-spend streak is ${plural(longest, 'day')}. Your current streak is ${plural(stats.noSpendStreak, 'day')}.`;
  }

  if (/\b(streak|no spend|no spend days)\b/.test(normalized)) {
    return stats.noSpendStreak > 0
      ? `Your current no-spend streak is ${stats.noSpendStreak} ${stats.noSpendStreak === 1 ? 'day' : 'days'}. It counts days in a row without an expense.`
      : 'Your current no-spend streak is 0 days. It starts on the next day without an expense.';
  }

  if (/\b(promise|promises|keep up)\b/.test(normalized)) {
    const results = stats.promiseResults;
    if (results.length === 0) return 'You have not made any keep-up promises yet. Pick a day in the calendar and set the most you plan to spend.';
    const kept = results.filter((r) => r.status === 'kept').length;
    const broken = results.filter((r) => r.status === 'broken').length;
    const pending = results.filter((r) => r.status === 'pending').length;
    const scored = kept + broken;
    return `You've made ${plural(results.length, 'keep-up promise')}: ${kept} kept, ${broken} broken, ${pending} still to come.${scored > 0 ? ` That's ${percentOf(kept, scored)}% kept so far.` : ''}`;
  }

  if (/\b(badge|badges|achievements?|unlocked|rewards?)\b/.test(normalized)) {
    const badges = stats.badges;
    if (badges.length === 0) return 'There are no badges to show yet.';
    const unlocked = badges.filter((badge) => badge.unlocked);
    const next = badges.filter((badge) => !badge.unlocked).sort((a, b) => b.progress - a.progress)[0];
    const have = unlocked.length > 0
      ? `You've unlocked ${unlocked.length} of ${badges.length} badges: ${unlocked.map((badge) => badge.label).join(', ')}.`
      : `You haven't unlocked any of the ${badges.length} badges yet.`;
    return next ? `${have} Closest next: ${next.label} (${Math.round(next.progress * 100)}%), ${next.description}` : `${have} That's all of them!`;
  }

  // ── Budget ───────────────────────────────────────────────────────────────
  if (/\b(afford|can i buy|enough money for|enough for)\b/.test(normalized)) {
    const amount = parseAmount(question);
    if (amount === null) return 'Tell me the price and I will check it, for example "Can I afford 500?"';
    const balance = stats.currentBalance;
    if (amount > balance) {
      return `Not yet. ${formatINR(amount)} is more than your balance of ${formatINR(balance)}; you would need ${formatINR(amount - balance)} more.`;
    }
    const parts = [`Your balance of ${formatINR(balance)} covers ${formatINR(amount)}, leaving ${formatINR(balance - amount)}.`];
    if (stats.budget.configured) {
      parts.push(stats.budget.remaining >= amount
        ? `It fits in what is left of this month's budget (${formatINR(stats.budget.remaining)}).`
        : `But it would put you ${formatINR(amount - stats.budget.remaining)} over this month's budget.`);
    }
    if (stats.goal.configured && !stats.goal.reached) {
      parts.push(`It would also add ${formatINR(amount)} to what you still need to save for your goal (now ${formatINR(stats.goal.remaining)}).`);
    }
    return parts.join(' ');
  }

  if (/\b(how much can i (still )?spend|can i spend|safe to spend|allowed to spend|daily allowance|spending allowance|left per day|per day for the rest|spend each day|spend per day for)\b/.test(normalized)) {
    const days = plural(daysLeftInMonth, 'day');
    if (stats.budget.configured) {
      if (stats.budget.remaining <= 0) {
        return `You've used all of this month's budget of ${formatINR(stats.budget.monthlyLimit)}${stats.budget.remaining < 0 ? ` and are ${formatINR(-stats.budget.remaining)} over` : ''}. Try to keep the remaining ${days} spend-free.`;
      }
      const left = leftToSpend(stats);
      if (left <= 0) {
        return `You have ${formatINR(stats.budget.remaining)} left in this month's budget, but your balance is ${formatINR(stats.currentBalance)}, so there is nothing to spend until you receive more money.`;
      }
      const limitedBy = left < stats.budget.remaining ? `, but only ${formatINR(left)} in your balance` : '';
      return `You have ${formatINR(stats.budget.remaining)} left in this month's budget${limitedBy}. Spread over the ${days} left (including today), that's about ${formatINR(left / daysLeftInMonth)} a day.`;
    }
    const goalNote = stats.goal.configured && !stats.goal.reached
      ? ` To stay on track for your savings goal, set aside ${formatINR(stats.goal.dailyNeeded)} a day first.`
      : '';
    return `You haven't set a monthly budget. Your balance is ${formatINR(stats.currentBalance)}; spread over the ${days} left this month, that's about ${formatINR(Math.max(0, stats.currentBalance) / daysLeftInMonth)} a day.${goalNote}`;
  }

  if (/\b(at this rate|on track|projected|projection|forecast|predict|end of (the )?month|will i (go )?over|going to go over|will i overspend|will i stay)\b/.test(normalized) && !/\b(goal|targets?)\b/.test(normalized)) {
    if (monthSpent === 0) return 'You have not spent anything this month yet, so there is nothing to project.';
    const projected = (monthSpent / now.getDate()) * daysInMonth;
    const base = `You've spent ${formatINR(monthSpent)} in the first ${plural(now.getDate(), 'day')} of this month. At this pace you'll spend about ${formatINR(projected)} by the end of the month.`;
    if (!stats.budget.configured) return `${base} Set a monthly budget in Budgets to see if that is within your limit.`;
    const gap = stats.budget.monthlyLimit - projected;
    return gap >= 0
      ? `${base} That's ${formatINR(gap)} under your budget of ${formatINR(stats.budget.monthlyLimit)}.`
      : `${base} That's ${formatINR(-gap)} over your budget of ${formatINR(stats.budget.monthlyLimit)}; aim for ${formatINR(Math.max(0, leftToSpend(stats)) / daysLeftInMonth)} a day to stay within it.`;
  }

  if (/\b(days (are )?(left|remaining)|when does the month end)\b/.test(normalized) && !/\b(goal|targets?)\b/.test(normalized)) {
    return `There ${daysLeftInMonth === 1 ? 'is' : 'are'} ${plural(daysLeftInMonth, 'day')} left this month, including today.`;
  }

  if (/\b(budget|limit|left to spend|overspend|overspending|over budget|too much)\b/.test(normalized)) {
    if (!stats.budget.configured) {
      return `You have spent ${formatINR(stats.budget.spentThisMonth)} this month, but you have not set a monthly budget. Set one in Budgets to see how much is left.`;
    }
    const remaining = stats.budget.remaining;
    const status = remaining >= 0
      ? `${formatINR(remaining)} remains.`
      : `You are ${formatINR(-remaining)} over the limit.`;
    return `This month's budget is ${formatINR(stats.budget.monthlyLimit)}. You've spent ${formatINR(stats.budget.spentThisMonth)} (${Math.round(stats.budget.percent)}%). ${status}`;
  }

  // ── Goals and targets ────────────────────────────────────────────────────
  if (/\b(when will i|how long (until|till|to|will it take)|how many (days|months|weeks) (until|till|to|will it take)|reach my|hit my)\b/.test(normalized)
    && /\b(goal|target|targets|reach|hit|save|saved)\b/.test(normalized)) {
    const { pace, days } = dailyNetPace(transactions, now);
    const paceText = `Over the last ${plural(days, 'day')} your balance has ${pace > 0 ? `grown by about ${formatINR(pace)} a day` : 'not grown'}.`;
    const wantsTargets = (/\btargets?\b/.test(normalized) && targets.length > 0) || !stats.goal.configured;
    if (wantsTargets) {
      if (targets.length === 0) return 'You have no savings goal or targets yet. Add one in Budgets and I can estimate when you will reach it.';
      let cumulative = 0;
      const lines = computeTargetPlans(targets, stats.currentBalance, now).map((plan) => {
        if (plan.reached) return `${plan.target.label}: already reached.`;
        cumulative += plan.remaining;
        if (pace <= 0) return `${plan.target.label}: ${formatINR(plan.remaining)} to go; not reachable at your current pace.`;
        const when = dateAfter(now, Math.ceil(cumulative / pace));
        return `${plan.target.label}: around ${formatDate(when)} (${when <= plan.target.targetDate ? 'on time' : `after its date of ${formatDate(plan.target.targetDate)}`}).`;
      });
      return `${paceText}\n${lines.join('\n')}`;
    }
    const goal = stats.goal;
    if (goal.reached) return `You've already reached your savings goal of ${formatINR(goal.targetAmount)}.`;
    if (pace <= 0) {
      return `${paceText} At this pace you won't reach your goal; save about ${formatINR(goal.dailyNeeded)} a day to hit ${formatINR(goal.targetAmount)} by ${formatDate(goal.targetDate)}.`;
    }
    const when = dateAfter(now, Math.ceil(goal.remaining / pace));
    return `${paceText} At that pace you'd reach ${formatINR(goal.targetAmount)} around ${formatDate(when)}, ${when <= goal.targetDate ? 'before' : 'after'} your target date of ${formatDate(goal.targetDate)}.`;
  }

  const asksDailySaving = /\b(goal|save each day|save per day|daily savings|how much should i save|need to save)\b/.test(normalized);

  if (/\b(targets|target plan|saving targets|savings targets|target)\b/.test(normalized) || (asksDailySaving && !stats.goal.configured)) {
    if (targets.length === 0) return 'You have no savings targets yet. Add one in Budgets to see how much to save each day.';
    const plans = computeTargetPlans(targets, stats.currentBalance, now);
    return plans
      .map((plan) => {
        if (plan.reached) return `${plan.target.label}: reached (${formatINR(plan.target.amount)}).`;
        if (plan.overdue) return `${plan.target.label}: ${formatINR(plan.remaining)} left; its target date has passed.`;
        return `${plan.target.label}: ${formatINR(plan.saved)} of ${formatINR(plan.target.amount)} saved; save ${formatINR(plan.dailyNeeded)} a day.`;
      })
      .join('\n');
  }

  if (asksDailySaving) {
    if (stats.goal.reached) {
      return `You've reached your savings goal of ${formatINR(stats.goal.targetAmount)}. Your current balance is ${formatINR(stats.goal.currentBalance)}.`;
    }
    if (stats.goal.overdue) {
      return `Your goal is ${formatINR(stats.goal.remaining)} away, and its target date has passed.`;
    }
    return `You've saved ${formatINR(stats.goal.currentBalance)} toward ${formatINR(stats.goal.targetAmount)} (${Math.round(stats.goal.percent)}%). That's ${formatINR(stats.goal.remaining)} to go; aim for ${formatINR(stats.goal.dailyNeeded)} per day until ${formatDate(stats.goal.targetDate)}.`;
  }

  // ── Overview ─────────────────────────────────────────────────────────────
  if (/\b(how am i doing|how is it going|hows it going|summary|summarize|overview|snapshot|financial health|health check|anything i should know|alerts?|warnings?|insights?)\b/.test(normalized)) {
    if (transactions.length === 0) return answerNoData();
    const monthIncome = sumAmount(spendByType(monthTransactions, 'in'));
    const lines = [
      `Balance: ${formatINR(stats.currentBalance)}.`,
      `This month: received ${formatINR(monthIncome)}, spent ${formatINR(monthSpent)}.`,
    ];
    if (stats.budget.configured) {
      lines.push(stats.budget.remaining >= 0
        ? `Budget: ${Math.round(stats.budget.percent)}% used, ${formatINR(stats.budget.remaining)} left.`
        : `Budget: ${formatINR(-stats.budget.remaining)} over the limit.`);
    }
    if (stats.goal.configured) lines.push(`Savings goal: ${Math.round(stats.goal.percent)}% of ${formatINR(stats.goal.targetAmount)}.`);
    lines.push(`No-spend streak: ${plural(stats.noSpendStreak, 'day')}.`);
    for (const alert of stats.alerts.slice(0, 3)) lines.push(`${alert.title}: ${alert.message}`);
    return lines.join('\n');
  }

  if (/\b(tip|tips|advice|cut back|reduce|save money|spend less|where can i save|suggestions?)\b/.test(normalized)) {
    const top = categoryTotals(expenses)[0];
    if (!top) return answerNoData();
    const savings = top[1] * 0.1;
    const extra = stats.coachTips.slice(1, 3).map((tip) => tip.message).join(' ');
    return `Your largest expense category is ${top[0]} at ${formatINR(top[1])}. Reducing it by 10% would save about ${formatINR(savings)}.${extra ? ` ${extra}` : ''}`;
  }

  // ── History ──────────────────────────────────────────────────────────────
  if (/\b(first (entry|transaction|expense|income)|since when|when did i start|how long have i been|start(ed)? tracking)\b/.test(normalized)) {
    const first = newestFirst(transactions).at(-1);
    if (!first) return answerNoData();
    const since = parseISODate(first.date);
    const days = since ? daysBetween(since, now) + 1 : 0;
    return `Your first entry is from ${formatDate(first.date)}, ${plural(days, 'day')} ago counting today. You've logged ${plural(transactions.length, 'entry', 'entries')} since then.`;
  }

  const asksLastEntry = /\b(last|latest|most recent|previous)\s+(expense|purchase|spend|spending|thing i bought|income|payment|deposit|time i (spent|bought|got|received|earned))\b/.test(normalized)
    || /\b(how long since|days since|when did i last|when was my last)\b/.test(normalized);
  if (asksLastEntry) {
    const type: TransactionType = /\b(income|payment|deposit|got|received|earned|receive|earn|get)\b/.test(normalized) ? 'in' : 'out';
    const last = newestFirst(spendByType(transactions, type))[0];
    if (!last) return type === 'in' ? 'You have not logged any money received yet.' : 'You have not logged any expenses yet.';
    const date = parseISODate(last.date);
    const ago = date ? daysBetween(date, now) : 0;
    const when = ago === 0 ? 'today' : ago === 1 ? 'yesterday' : `${plural(ago, 'day')} ago`;
    return type === 'in'
      ? `You last received money ${when} (${formatDate(last.date)}): ${formatINR(last.amount)} from ${describe(last)}.`
      : `Your last expense was ${when} (${formatDate(last.date)}): ${formatINR(last.amount)} for ${describe(last)} (${last.category}).`;
  }

  if (/\b(recent|latest|last transactions|transactions list|what did i buy)\b/.test(normalized)) {
    const scoped = period ? inPeriod(transactions, period) : transactions;
    if (scoped.length === 0) return period ? `You have no entries${suffix(period)}.` : answerNoData();
    const recent = newestFirst(scoped).slice(0, 5);
    return `Here are your ${recent.length} most recent entries${suffix(period)}:\n${recent
      .map((transaction) => {
        const direction = transaction.type === 'out' ? 'Spent' : 'Received';
        return `${formatDate(transaction.date)}: ${direction.toLowerCase()} ${formatINR(transaction.amount)}, ${describe(transaction)}`;
      })
      .join('\n')}`;
  }

  if (/\bhow many\b/.test(normalized) && /\b(transactions?|entries|entry|expenses?|purchases?|times|payments?|incomes?)\b/.test(normalized)) {
    const scope = period ?? allTime;
    const type: TransactionType | null = /\b(incomes?|received|payments? received|earned|got)\b/.test(normalized)
      ? 'in'
      : /\b(expenses?|purchases?|times|spent|bought)\b/.test(normalized) ? 'out' : null;
    let matches = inPeriod(transactions, scope);
    if (type) matches = spendByType(matches, type);
    if (category) matches = matches.filter((t) => t.category === category[0]);
    if (item) matches = matches.filter(mentionsItem);
    const noun = type === 'in' ? ['income entry', 'income entries'] : type === 'out' ? ['expense', 'expenses'] : ['entry', 'entries'];
    return `You've logged ${plural(matches.length, noun[0], noun[1])}${category ? ` for ${category[0]}` : ''}${item ? ` mentioning "${item}"` : ''} ${scope.label}${matches.length > 0 && type ? `, worth ${formatINR(sumAmount(matches))}` : ''}.`;
  }

  // ── Categories ───────────────────────────────────────────────────────────
  if (/\b(most (often|frequent|frequently|common)|how often|usually spend|usual)\b/.test(normalized)) {
    const scoped = spendByType(period ? inPeriod(transactions, period) : transactions, 'out');
    if (scoped.length === 0) return answerNoData();
    const counts = new Map<string, number>();
    for (const t of scoped) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    const [top, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return `You spend on ${top} most often${suffix(period)}: ${plural(count, 'expense')} out of ${scoped.length} (${percentOf(count, scoped.length)}%).`;
  }

  if (/\b(least|lowest|smallest)\b.*\bcategor|\bspend (the )?least\b|\bleast (spent|spending)\b/.test(normalized)) {
    const totals = categoryTotals(period ? inPeriod(transactions, period) : transactions);
    const bottom = totals.at(-1);
    if (!bottom) return answerNoData();
    return `${bottom[0]} is the category you spend the least on${suffix(period)}: ${formatINR(bottom[1])}.`;
  }

  if (/\b(where (does|did) my (money|income) come from|income sources?|sources? of income|income by (source|category)|income breakdown)\b/.test(normalized)) {
    const totals = categoryTotals(period ? inPeriod(transactions, period) : transactions, 'in');
    const total = totals.reduce((sum, [, amount]) => sum + amount, 0);
    if (totals.length === 0) return 'You have not logged any money received yet.';
    return `Where your money comes from${suffix(period)}:\n${totals
      .map(([source, amount]) => `${source}: ${formatINR(amount)} (${percentOf(amount, total)}%)`)
      .join('\n')}`;
  }

  if (/\b(where did i spend (the )?most|top spending category|biggest spending category|top category|most spent on|spend the most on)\b/.test(normalized)) {
    const scoped = spendByType(period ? inPeriod(transactions, period) : transactions, 'out');
    const top = categoryTotals(scoped)[0];
    if (!top) return period ? `You have no expenses${suffix(period)}.` : answerNoData();
    return `${top[0]} is your biggest spending category${suffix(period)} at ${formatINR(top[1])}, or ${percentOf(top[1], sumAmount(scoped))}% of your logged expenses.`;
  }

  if (/\b(biggest|largest|highest|most)\s+(income|payment|earning|earnings|deposit|amount i (received|got)|money i (received|got))\b/.test(normalized)) {
    const biggest = [...spendByType(period ? inPeriod(transactions, period) : transactions, 'in')].sort((a, b) => b.amount - a.amount)[0];
    if (!biggest) return 'You have not logged any money received yet.';
    return `Your biggest income${suffix(period)} is ${formatINR(biggest.amount)} from ${describe(biggest)} on ${formatDate(biggest.date)}.`;
  }

  if (/\b(most expensive|biggest|highest|worst|costliest|heaviest|priciest)\s+(spending\s+)?day\b|\bwhich (day|date) did i spend (the )?most\b|\bday i spent (the )?most\b/.test(normalized)) {
    const totals = new Map<string, number>();
    for (const t of spendByType(period ? inPeriod(transactions, period) : transactions, 'out')) {
      totals.set(t.date, (totals.get(t.date) ?? 0) + t.amount);
    }
    const top = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top) return answerNoData();
    return `Your biggest spending day${suffix(period)} was ${formatDate(top[0])}, when you spent ${formatINR(top[1])}.`;
  }

  if (/\b(day of (the )?week|which (week)?day do i|what (week)?day do i|by weekday|weekday breakdown|days of the week)\b/.test(normalized)) {
    const totals = WEEKDAYS.map(() => 0);
    for (const t of spendByType(period ? inPeriod(transactions, period) : transactions, 'out')) {
      const date = parseISODate(t.date);
      if (date) totals[date.getDay()] += t.amount;
    }
    const total = totals.reduce((sum, amount) => sum + amount, 0);
    if (total === 0) return answerNoData();
    const order = WEEKDAYS.map((name, index) => [name, totals[index]] as const).sort((a, b) => b[1] - a[1]);
    return `You spend the most on ${order[0][0]}s${suffix(period)} (${formatINR(order[0][1])}, ${percentOf(order[0][1], total)}%).\n${order
      .filter(([, amount]) => amount > 0)
      .map(([name, amount]) => `${name}: ${formatINR(amount)}`)
      .join('\n')}`;
  }

  if (/\b(smallest|cheapest|lowest|least expensive|tiniest)\b/.test(normalized)) {
    const smallest = [...spendByType(period ? inPeriod(transactions, period) : transactions, 'out')].sort((a, b) => a.amount - b.amount)[0];
    if (!smallest) return answerNoData();
    return `Your smallest expense${suffix(period)} is ${formatINR(smallest.amount)} for ${describe(smallest)} (${smallest.category}) on ${formatDate(smallest.date)}.`;
  }

  if (/\b(biggest|largest|most expensive|highest expense|top purchase)\b/.test(normalized)) {
    const biggest = [...spendByType(period ? inPeriod(transactions, period) : transactions, 'out')].sort((a, b) => b.amount - a.amount)[0];
    if (!biggest) return period ? `You have no expenses${suffix(period)}.` : answerNoData();
    return `Your biggest logged expense${suffix(period)} is ${formatINR(biggest.amount)} for ${describe(biggest)} (${biggest.category}) on ${formatDate(biggest.date)}.`;
  }

  if (/\b(average|typical|mean|usual)\s+(expense|purchase|transaction|spend|amount|payment)\b/.test(normalized)) {
    const scoped = spendByType(period ? inPeriod(transactions, period) : transactions, 'out');
    if (scoped.length === 0) return answerNoData();
    return `Your average expense${suffix(period)} is ${formatINR(sumAmount(scoped) / scoped.length)}, across ${plural(scoped.length, 'expense')}.`;
  }

  if (/\b(category|categories|breakdown|where did i spend|spending by)\b/.test(normalized)) {
    const scoped = period ? inPeriod(transactions, period) : transactions;
    const totals = categoryTotals(scoped);
    const total = sumAmount(spendByType(scoped, 'out'));
    if (totals.length === 0) return period ? `You have no expenses${suffix(period)}.` : answerNoData();
    return `Your spending by category${suffix(period)}:\n${totals
      .map(([name, amount]) => `${name}: ${formatINR(amount)} (${percentOf(amount, total)}%)`)
      .join('\n')}`;
  }

  // ── Trends ───────────────────────────────────────────────────────────────
  if (/\b(compare|compared|vs|versus|than|difference)\b/.test(normalized) && /\b(last|previous) month\b/.test(normalized)) {
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevLast = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    const sameDayEnd = toISODate(new Date(prevStart.getFullYear(), prevStart.getMonth(), Math.min(now.getDate(), prevLast)));
    const prev = spendByType(transactions, 'out').filter((t) => t.date >= toISODate(prevStart));
    const prevToDate = sumAmount(prev.filter((t) => t.date <= sameDayEnd));
    const prevTotal = sumAmount(prev.filter((t) => t.date <= toISODate(new Date(now.getFullYear(), now.getMonth(), 0))));
    const diff = monthSpent - prevToDate;
    const verdict = diff === 0 ? 'exactly the same' : `${formatINR(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`;
    return `So far this month you've spent ${formatINR(monthSpent)}. Over the same ${plural(now.getDate(), 'day')} of ${formatMonthYear(prevStart)} you spent ${formatINR(prevToDate)}, so that's ${verdict}. ${formatMonthYear(prevStart)} ended at ${formatINR(prevTotal)}.`;
  }

  if (/\b(trend|trends|over time|month by month|by month|monthly (breakdown|history|totals?|trend)|each month|every month|past months)\b/.test(normalized)) {
    if (transactions.length === 0) return answerNoData();
    const lines: string[] = [];
    for (let back = 5; back >= 0; back -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
      const p = monthPeriod(start.getFullYear(), start.getMonth(), '');
      const rows = inPeriod(transactions, p);
      if (rows.length === 0 && lines.length === 0) continue;
      lines.push(`${formatMonthYear(start)}: spent ${formatINR(sumAmount(spendByType(rows, 'out')))}, received ${formatINR(sumAmount(spendByType(rows, 'in')))}`);
    }
    return `Month by month:\n${lines.join('\n')}`;
  }

  if (/\b(per month|a month|monthly average|average month|on average each month)\b/.test(normalized)) {
    const first = [...transactions].map((t) => t.date).sort()[0];
    if (!first) return answerNoData();
    const firstDate = parseISODate(first) ?? now;
    const fullMonths = (now.getFullYear() - firstDate.getFullYear()) * 12 + now.getMonth() - firstDate.getMonth();
    if (fullMonths < 1) return `You've only been tracking this month so far, and you've spent ${formatINR(monthSpent)}.`;
    const before = sumAmount(expenses.filter((t) => t.date < thisMonth.start));
    return `Over your ${plural(fullMonths, 'month')} before this one, you spent about ${formatINR(before / fullMonths)} a month. This month so far: ${formatINR(monthSpent)}.`;
  }

  if (/\b(weekend|weekends|weekday|weekdays)\b/.test(normalized)) {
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

  // ── Income vs spending ───────────────────────────────────────────────────
  if (/\b(compare|cash flow|savings rate|net|saved|in vs out|income and (spending|expenses)|income vs|income versus)\b/.test(normalized)) {
    const scope = period ?? thisMonth;
    const rows = inPeriod(transactions, scope);
    const income = sumAmount(spendByType(rows, 'in'));
    const spent = sumAmount(spendByType(rows, 'out'));
    const net = income - spent;
    const rate = income > 0 ? Math.round((net / income) * 100) : null;
    return `${capitalize(scope.label)} you've received ${formatINR(income)} and spent ${formatINR(spent)}. Your net is ${net >= 0 ? 'up' : 'down'} ${formatINR(Math.abs(net))}${rate === null ? '.' : ` (${rate}% of income).`}`;
  }

  if (/\b(day|daily|average|per day)\b/.test(normalized) && !/\bweek ?day\b/.test(normalized)) {
    const scope = period ?? thisMonth;
    const rows = spendByType(inPeriod(transactions, scope), 'out');
    const spent = sumAmount(rows);
    const dates = new Set(rows.map((transaction) => transaction.date));
    const average = dates.size > 0 ? spent / dates.size : 0;
    const firstDate = parseISODate(scope.start === ALL_TIME_START ? ([...transactions].map((t) => t.date).sort()[0] ?? today) : scope.start) ?? now;
    const endDate = parseISODate(scope.end < today ? scope.end : today) ?? now;
    const calendarDays = Math.max(1, daysBetween(firstDate, endDate) + 1);
    return `You've spent ${formatINR(spent)} ${scope.label} across ${dates.size} days with expenses, averaging ${formatINR(average)} per active spending day (${formatINR(spent / calendarDays)} per calendar day).`;
  }

  // ── Things bought, from notes ────────────────────────────────────────────
  if (item) {
    const scope = period ?? allTime;
    const matches = spendByType(inPeriod(transactions, scope), 'out').filter(mentionsItem);
    if (matches.length === 0) return `I couldn't find any expenses${suffix(period)} with "${item}" in the note.`;
    return `You've spent ${formatINR(sumAmount(matches))} on ${item} ${scope.label}, across ${plural(matches.length, 'expense')}. The last one was ${formatDate(newestFirst(matches)[0].date)}.`;
  }

  if (/\b(balance|have i got|do i have|have left|money left|left over|net worth|wallet)\b/.test(normalized) && !category && !period) {
    return `Your current balance is ${formatINR(stats.currentBalance)}. That's based on ${formatINR(stats.totalIn)} received and ${formatINR(stats.totalOut)} spent across your logged transactions.`;
  }

  // ── Amount for a period, category or income source ───────────────────────
  const asksIncome = /\b(earn|earned|earning|earnings|receive|received|receiving|income|got|get|gotten|made|make)\b/.test(normalized);
  const asksSpend = /\b(spend|spent|spending|expense|expenses|cost|costs|pay|paid|buy|bought|purchases?|shopping)\b/.test(normalized);
  if (asksIncome || asksSpend || category || (period && /\bhow much\b/.test(normalized))) {
    const type: TransactionType = category?.[1] ?? (asksIncome && !asksSpend ? 'in' : 'out');
    const scope = period ?? (category ? allTime : thisMonth);
    const rows = spendByType(inPeriod(transactions, scope), type);
    const matches = category ? rows.filter((t) => t.category === category[0]) : rows;
    const total = sumAmount(matches);
    if (type === 'in') {
      return `You've received ${formatINR(total)}${category ? ` from ${category[0]}` : ''} ${scope.label} across ${plural(matches.length, 'entry', 'entries')}.`;
    }
    if (category) {
      return matches.length > 0
        ? `You've spent ${formatINR(total)} on ${category[0]} ${scope.label} across ${plural(matches.length, 'expense')} (${percentOf(total, sumAmount(rows))}% of your spending ${scope.label}).`
        : `You have no ${category[0]} expenses logged ${scope.label}.`;
    }
    if (matches.length === 0) return `You haven't logged any spending ${scope.label}.`;
    return `You've spent ${formatINR(total)} ${scope.label} across ${plural(matches.length, 'expense')}.`;
  }

  if (/\b(balance|available|how much money|how much do i have|have left|money left|left over|net worth|wallet)\b/.test(normalized)) {
    return `Your current balance is ${formatINR(stats.currentBalance)}. That's based on ${formatINR(stats.totalIn)} received and ${formatINR(stats.totalOut)} spent across your logged transactions.`;
  }

  if (transactions.length === 0) return answerNoData();
  return 'That question is not supported yet. Try "How am I doing?", "How much did I spend last month?", "How much did I spend on food this week?", "Can I afford 500?" or type "help" for everything I can answer.';
}
