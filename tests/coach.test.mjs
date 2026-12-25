// Run with `npm test`. Covers which questions the Money Coach can answer and the figures it gives.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { answerLocalCoachQuestion, COACH_SUGGESTIONS } = await import('../src/utils/moneyCoach.ts');
const { computeBudgetStatus, computeGoalProgress, currentBalance, noSpendStreak, totalIn, totalOut } = await import('../src/utils/stats.ts');
const { setActiveCurrency } = await import('../src/utils/format.ts');

setActiveCurrency('INR');
const now = new Date('2026-12-24T09:00');
let id = 0;
const row = (date, amount, type = 'out', category = 'Food', note = '') => ({ id: String(id++), date, type, category, amount, note, createdAt: id });
const transactions = [
  row('2026-10-01', 2000, 'in', 'Pocket Money'),
  row('2026-11-01', 2000, 'in', 'Pocket Money'),
  row('2026-11-05', 300, 'out', 'Travel', 'bus pass'),
  row('2026-11-20', 150, 'out', 'Food', 'pizza'),
  row('2026-12-01', 2000, 'in', 'Pocket Money'),
  row('2026-12-10', 500, 'in', 'Part Time Work', 'tutoring'),
  row('2026-12-12', 120, 'out', 'Food', 'pizza'),
  row('2026-12-19', 80, 'out', 'Entertainment', 'movie'),
  row('2026-12-21', 40, 'out', 'Stationery', 'pens'),
];
const balance = currentBalance(transactions);
const stats = {
  totalIn: totalIn(transactions),
  totalOut: totalOut(transactions),
  currentBalance: balance,
  transactionCount: transactions.length,
  categoryBreakdown: [],
  topCategory: null,
  goal: computeGoalProgress({ targetAmount: 10000, targetDate: '2027-06-30' }, balance, now),
  budget: computeBudgetStatus({ monthlyLimit: 1000 }, transactions, now),
  noSpendStreak: noSpendStreak(transactions, now),
  alerts: [],
  badges: [{ id: 'b', label: 'Saver', description: 'Save 1000', icon: 'x', unlocked: true, progress: 1 }],
  coachTips: [],
  promiseResults: [],
};
const ask = (q) => answerLocalCoachQuestion(q, { transactions, stats, targets: [], now });

test('every suggested question gets a real answer', () => {
  for (const question of COACH_SUGGESTIONS) {
    const answer = ask(question);
    assert.doesNotMatch(answer, /not supported/, question);
    if (process.env.COACH_DEBUG) console.log(`Q: ${question}\nA: ${answer}\n`);
  }
});

test('periods, categories and notes pick the right entries', () => {
  assert.match(ask('How much did I spend this month?'), /₹240 this month across 3 expenses/);
  assert.match(ask('How much did I spend last month?'), /₹450 in November 2026/);
  assert.match(ask('How much did I spend in november'), /₹450/);
  assert.match(ask('How much did I spend on food in total?'), /₹270 on Food in total across 2 expenses/);
  assert.match(ask('How much did I spend on pizza?'), /₹270 on pizza/);
  assert.match(ask('How many times did I buy pizza this month?'), /1 expense mentioning "pizza" this month/);
  assert.match(ask('How much pocket money did I get this year?'), /₹6,000 from Pocket Money this year/);
  assert.match(ask('How much did I spend yesterday?'), /haven't logged any spending yesterday/);
  assert.match(ask('Which day of the week do I spend most?'), /Thursdays/); // 2026-11-05 is a Thursday
});

test('budget, affordability and trends use the right figures', () => {
  assert.match(ask('How much can I spend per day?'), /₹760 left/);
  assert.match(ask('Can I afford 1,500?'), /leaving ₹4,310/);
  assert.match(ask('Can I afford 9000?'), /^Not yet/);
  assert.match(ask('Am I spending more than last month?'), /₹210 less/);
  assert.match(ask('What is my longest no-spend streak?'), /\d+ days/);
  assert.match(ask('When will I reach my targets?'), /around .* before your target date/);
  assert.match(ask('hello'), /^Hi!/);
});
