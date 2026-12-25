// Run with `npm test`. Covers the limit on password guesses, and that a downloaded copy can be restored.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { afterWrongPassword, minutesToWait } = await import('../src/utils/attempts.ts');
const { EMPTY_DATA, addMissing } = await import('../src/utils/merge.ts');
const { loadAttempts, readCopy, saveAttempts } = await import('../src/utils/storage.ts');

test('every fifth wrong password starts a longer wait', () => {
  let attempts = { count: 0, until: 0 };
  const waits = Array.from({ length: 30 }, () => minutesToWait((attempts = afterWrongPassword(attempts, 1000)), 1000));
  assert.deepEqual(waits.filter((wait) => wait > 0), [1, 2, 4, 8, 15, 15]);
  assert.deepEqual([waits[3], waits[4], waits[5]], [0, 1, 0]);
  assert.equal(minutesToWait({ count: 5, until: 61_000 }, 61_000), 0);
  assert.equal(minutesToWait({ count: 5, until: 1e15 }, 0), 15);
});

test('signing in to one account keeps the wrong-password count of another', () => {
  const saved = new Map([['moneywise.attempts', '{"count":4,"until":0}']]);
  globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  assert.deepEqual(loadAttempts('asha'), { count: 0, until: 0 });
  saveAttempts('asha', { count: 4, until: 9 });
  saveAttempts('ravi', { count: 1, until: 0 });
  saveAttempts('ravi', null);
  assert.deepEqual(loadAttempts('asha'), { count: 4, until: 9 });
  assert.deepEqual(loadAttempts('ravi'), { count: 0, until: 0 });
});

const row = (id, amount = 10) => ({ id, date: '2026-12-01', type: 'out', category: 'Food', amount, createdAt: 1 });
const full = {
  transactions: [{ ...row('a'), note: 'चाय, "tea"' }, row('b')],
  goal: null,
  budget: { monthlyLimit: 4000 },
  promises: [{ id: 'p', date: '2026-12-02', limit: 50, createdAt: 1 }],
  targets: [{ id: 't', label: 'Bike', amount: 9000, targetDate: '2027-06-01', createdAt: 1 }],
};

test('a downloaded copy restores everything into an empty account', () => {
  const file = JSON.stringify({ profile: { name: 'Asha' }, ...full }, null, 2);
  assert.deepEqual(addMissing(EMPTY_DATA, readCopy(file)), full);
});

test('restoring adds what is missing and never changes what is there', () => {
  const now = { ...EMPTY_DATA, transactions: [row('a', 99), row('c')], budget: { monthlyLimit: 1 } };
  const next = addMissing(now, full);
  assert.deepEqual(next.transactions.map((t) => [t.id, t.amount]).sort(), [['a', 99], ['b', 10], ['c', 10]]);
  assert.deepEqual(next.budget, { monthlyLimit: 1 });
  assert.deepEqual(addMissing(next, full), next);
});

test('a file that is not a copy is refused', () => {
  for (const text of ['', 'hello', '[]', 'null', '{}', '{"transactions":[{"amount":"x"}]}']) assert.equal(readCopy(text), null);
});
