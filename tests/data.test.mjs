// Run with `npm test`. Covers what decides whether someone's entries survive a sync or a damaged save.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

// The source files import each other without the .ts that Node needs.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { EMPTY_DATA, applyChanges, mergeFinanceData } = await import('../src/utils/merge.ts');
const { normalizeFinanceData } = await import('../src/utils/storage.ts');

const row = (id, amount = 10) => ({ id, date: '2026-12-01', type: 'out', category: 'Food', amount, createdAt: 1 });
const data = (transactions, rest = {}) => ({ ...EMPTY_DATA, transactions, ...rest });
const amounts = (d) => Object.fromEntries(d.transactions.map((t) => [t.id, t.amount]).sort());

test('two devices keep each other\'s additions, edits and deletions', () => {
  const base = data([row('a'), row('b'), row('c'), row('d')]);
  const here = data([row('new-here'), row('a', 99), row('c'), row('d')]); // edited a, deleted b
  const cloud = data([row('a'), row('b'), row('c', 55), row('new-there')]); // edited c, deleted d
  assert.deepEqual(amounts(applyChanges(base, here, cloud)), { a: 99, c: 55, 'new-here': 10, 'new-there': 10 });
});

test('a device without changes takes the cloud copy, also when it is empty', () => {
  const base = data([row('a')], { budget: { monthlyLimit: 5 } });
  assert.deepEqual(applyChanges(base, base, EMPTY_DATA), EMPTY_DATA);
});

test('applying the same changes twice gives the same result', () => {
  const base = data([row('a')]);
  const here = data([row('b'), row('a', 3)], { goal: { targetAmount: 1, targetDate: '2027-01-01' } });
  const once = applyChanges(base, here, data([row('a'), row('z')]));
  assert.deepEqual(applyChanges(base, here, once), once);
});

test('with an unknown starting point nothing is lost', () => {
  assert.deepEqual(amounts(applyChanges(EMPTY_DATA, data([row('a', 2)]), data([row('a', 1), row('b')]))), { a: 2, b: 10 });
});

test('combining two accounts keeps both', () => {
  assert.deepEqual(amounts(mergeFinanceData(data([row('a')]), data([row('b')]))), { a: 10, b: 10 });
});

test('damaged rows are left out or repaired, and good rows survive', () => {
  const good = { ...row('ok'), note: 'lunch' };
  const read = normalizeFinanceData({
    transactions: [null, 7, good, { ...row('x'), date: undefined }, { ...row('x'), amount: null }, { ...row('odd'), category: 'Rent', note: {} }],
    goal: 'x',
    budget: { monthlyLimit: 'lots' },
    promises: 'x',
    target: { label: 'Bike', amount: 5, targetDate: '2027-01-01', createdAt: 2 },
  });
  assert.deepEqual(read.transactions, [good, { ...row('odd'), category: 'Other' }]);
  assert.deepEqual([read.goal, read.budget, read.promises], [null, null, []]);
  assert.equal(read.targets[0].label, 'Bike');
  for (const value of [null, true, 'x', []]) assert.deepEqual(normalizeFinanceData(value), EMPTY_DATA);
});
