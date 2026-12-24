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

const at = (iso) => new Date(iso);

test('greets by time of day, and by birthday first', () => {
  assert.equal(greeting('Asha', undefined, at('2026-12-24T04:59')), 'Good evening, Asha');
  assert.equal(greeting('Asha', undefined, at('2026-12-24T05:00')), 'Good morning, Asha');
  assert.equal(greeting('Asha', undefined, at('2026-12-24T12:00')), 'Good afternoon, Asha');
  assert.equal(greeting('', undefined, at('2026-12-24T17:00')), 'Good evening');
  assert.equal(greeting('Asha', '2008-12-24', at('2026-12-24T09:00')), 'Happy birthday, Asha');
  assert.equal(greeting('Asha', 'not a date', at('2026-12-24T09:00')), 'Good morning, Asha');
});

test('the daily note never promises more than the budget has left', () => {
  const stats = (remaining, state = 'safe') => ({ budget: { state, remaining }, noSpendStreak: 0, transactionCount: 1 });
  assert.equal(dayNote(stats(4000), at('2026-12-24T09:00')), 'You can spend ₹500 a day for the rest of December.');
  assert.equal(dayNote(stats(99), at('2026-12-31T09:00')), 'You can spend ₹99 today and stay within your budget.');
  assert.equal(dayNote(stats(3), at('2026-12-24T09:00')), 'Your balance and no-spend streak');
  assert.equal(dayNote(stats(-50, 'exceeded'), at('2026-12-24T09:00')), 'Your balance and no-spend streak');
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
