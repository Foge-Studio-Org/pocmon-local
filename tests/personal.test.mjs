// Run with `npm test`. Covers the greeting and the badges people are told they earned.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { dayNote, greeting } = await import('../src/utils/greeting.ts');
const { buildBadges, withoutOpening } = await import('../src/utils/badges.ts');
const { buildSmartAlerts } = await import('../src/utils/alerts.ts');
const { computeBudgetStatus, computeTargetPlans, isOverdrawn } = await import('../src/utils/stats.ts');
const { showsBanner } = await import('../src/utils/banner.ts');
const { birthDateProblem, isTooYoung, signUpProblem } = await import('../src/utils/validation.ts');

const at = (iso) => new Date(iso);

test('greets by time of day, and by birthday first', () => {
  assert.equal(greeting('Asha', undefined, at('2026-12-24T04:59')), 'Good evening, Asha');
  assert.equal(greeting('Asha', undefined, at('2026-12-24T05:00')), 'Good morning, Asha');
  assert.equal(greeting('Asha', undefined, at('2026-12-24T12:00')), 'Good afternoon, Asha');
  assert.equal(greeting('', undefined, at('2026-12-24T17:00')), 'Good evening');
  assert.equal(greeting('Asha', '2008-12-24', at('2026-12-24T09:00')), 'Happy birthday, Asha');
  assert.equal(greeting('Asha', 'not a date', at('2026-12-24T09:00')), 'Good morning, Asha');
});

test('a date of birth must be real and make the person 13 or older', () => {
  const bornYearsAgo = (years, days = 0) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - years);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  assert.equal(birthDateProblem(bornYearsAgo(13, -1)), null);
  assert.match(birthDateProblem(bornYearsAgo(13, 1)), /13 or older/);
  assert.match(birthDateProblem(bornYearsAgo(-1)), /valid/);
  assert.match(birthDateProblem('2010-02-30'), /valid/);
  assert.match(birthDateProblem('0008-02-03'), /valid/);
  assert.equal(isTooYoung(bornYearsAgo(13, 1)), true);
  assert.equal(isTooYoung(bornYearsAgo(13, -1)), false);
  assert.equal(isTooYoung(''), false);
});

test('the daily note never promises more than the budget has left', () => {
  const stats = (remaining, state = 'safe') => ({ budget: { state, remaining }, noSpendStreak: 0, transactionCount: 1 });
  assert.equal(dayNote(stats(4000), at('2026-12-24T09:00')), 'You can spend ₹500 a day for the rest of December. Your budget has ₹4,000 left.');
  assert.equal(dayNote(stats(99), at('2026-12-31T09:00')), 'You can spend ₹99 today. Your budget has ₹99 left.');
  assert.equal(dayNote(stats(3), at('2026-12-24T09:00')), 'Your balance and no-spend streak');
  assert.equal(dayNote(stats(-50, 'exceeded'), at('2026-12-24T09:00')), 'Your balance and no-spend streak');
});

test('the daily note never promises more than the balance, once income is on record', () => {
  const note = (totalIn, currentBalance) =>
    dayNote({ budget: { state: 'safe', remaining: 480 }, totalIn, currentBalance, noSpendStreak: 0, transactionCount: 1 }, at('2026-12-25T09:00'));
  assert.equal(note(100, 70), 'You can spend ₹10 a day for the rest of December. Your budget has ₹480 left, but your balance is ₹70.');
  assert.equal(note(12.35, -7.65), 'Your balance and no-spend streak');
  assert.equal(note(0, -20), 'You can spend ₹68 a day for the rest of December. Your budget has ₹480 left.');
});

test('the daily note shares out the balance when there is no budget, and says what limits it', () => {
  const now = at('2027-01-01T09:00');
  const note = (limit, hasTarget, currentBalance = 10000) =>
    dayNote({ budget: computeBudgetStatus(limit && { monthlyLimit: limit }, [], now), totalIn: 10000, currentBalance, noSpendStreak: 0, transactionCount: 1 }, now, hasTarget);
  assert.equal(note(null), 'You can spend ₹322 a day for the rest of January.');
  assert.equal(note(null, true), 'You can spend ₹322 a day for the rest of January, if you save nothing for your target.');
  assert.equal(note(500), 'You can spend ₹16 a day for the rest of January. Your budget has ₹500 left.');
  assert.equal(note(null, false, -50), 'Your balance and no-spend streak');
});

test('spending more than was received warns, and is not under budget', () => {
  const budget = { configured: true, state: 'safe', spentThisMonth: 20 };
  const badge = (overdrawn) =>
    buildBadges({ transactions: [], currentBalance: 0, hasTarget: false, targetPercent: 0, budget, overdrawn, noSpendStreak: 0, promiseResults: [] })
      .find((b) => b.id === 'under-budget').unlocked;
  assert.deepEqual([badge(false), badge(true)], [true, false]);
  assert.deepEqual(
    [[12.35, -7.65], [12.35, 0], [0, -20]].map(([totalIn, currentBalance]) => isOverdrawn({ totalIn, currentBalance })),
    [true, false, false],
  );
  const alerts = buildSmartAlerts({ transactions: [], topCategory: null, totalOut: 20, goal: {}, budget: {}, overdrawnBy: 7.65, promiseResults: [], noSpendStreak: 0 });
  assert.match(alerts.find((a) => a.id === 'balance').message, /₹7\.65 more than/);
});

test('days left for a target count today, as the budget does', () => {
  const plan = (targetDate) => {
    const [p] = computeTargetPlans([{ id: 't', label: 'Laptop', amount: 100, targetDate, createdAt: 1 }], 0, at('2026-12-25T09:00'));
    return [p.daysRemaining, p.dailyNeeded, p.overdue];
  };
  assert.deepEqual(plan('2026-12-31'), [7, 15, false]);
  assert.deepEqual(plan('2026-12-25'), [1, 100, false]);
  assert.deepEqual(plan('2026-12-24'), [0, 0, true]);
});

test('sign-up reports the first problem from the top', () => {
  assert.equal(signUpProblem({ name: ' ', email: 'x', password: '' }), 'Enter your name.');
  assert.equal(signUpProblem({ name: 'Asha', email: 'x', password: '' }), 'Enter a valid email address.');
  assert.equal(signUpProblem({ name: 'Asha', email: 'a@b.co', password: '1234567' }), 'Password must be at least 8 characters.');
  assert.equal(signUpProblem({ name: 'Asha', email: 'a@b.co', password: '12345678' }), null);
});

test('everyone has the new user badge, and savings targets earn theirs', () => {
  const unlocked = (hasTarget, targetPercent) =>
    buildBadges({ transactions: [], currentBalance: 0, hasTarget, targetPercent, budget: { configured: false }, noSpendStreak: 0, promiseResults: [] })
      .filter((b) => b.unlocked).map((b) => b.id);
  assert.deepEqual(unlocked(false, 0), ['new-user']);
  assert.deepEqual(unlocked(true, 0), ['new-user', 'goal-set']);
  assert.deepEqual(unlocked(true, 100), ['new-user', 'goal-25', 'goal-50', 'goal-100', 'goal-75', 'goal-set']);
});

test('money someone already had when they joined earns no badges', () => {
  const rows = [{ id: 'opening-abc-1' }, { id: 'txn-abc-2' }];
  assert.deepEqual(withoutOpening(rows).map((t) => t.id), ['txn-abc-2']);
});

test('the ad shows only on its own screens, with nothing open over them', () => {
  const clear = { screen: 'overview', covered: false, dialogOpen: false, keyboardOpen: false, unsaved: false, online: true };
  for (const screen of ['overview', 'transactions', 'goals', 'calendar', 'coach']) assert.equal(showsBanner({ ...clear, screen }), true, screen);
  assert.equal(showsBanner({ ...clear, screen: 'profile' }), false);
  for (const reason of ['covered', 'dialogOpen', 'keyboardOpen', 'unsaved']) assert.equal(showsBanner({ ...clear, [reason]: true }), false, reason);
  assert.equal(showsBanner({ ...clear, online: false }), false);
});
