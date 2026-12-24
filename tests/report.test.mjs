// Run with `npm test`. Covers which entries an export includes and the bars it draws.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { axisTop, buildReport } = await import('../src/utils/report.ts');

const now = new Date('2026-12-24T09:00');
const row = (date, amount, more = {}) => ({ id: date, date, type: 'out', category: 'Food', amount, createdAt: 1, ...more });

test('a period includes today and stops at its first day', () => {
  const rows = [row('2026-12-24', 1), row('2026-12-18', 2), row('2026-12-17', 4), row('2026-01-01', 8), row('2026-12-30', 16)];
  const spent = (days) => buildReport(rows, days, now).spent;
  assert.equal(spent(1), 1);
  assert.equal(spent(7), 3);
  assert.equal(spent(8), 7);
  assert.equal(spent(null), 31);
});

test('averages count from the first entry, and no entries is not an error', () => {
  const report = buildReport([row('2026-12-23', 10)], 90, now);
  assert.deepEqual([report.from, report.days, report.noSpendDays], ['2026-12-23', 2, 1]);
  assert.equal(buildReport([], 30, now).days, 1);
  assert.equal(buildReport([], null, now).entries.length, 0);
});

test('the bars add up to the total, whatever the period', () => {
  const rows = [row('2026-12-24', 1), row('2026-12-17', 2), row('2026-10-02', 4), row('2025-03-05', 8), row('2019-01-01', 16)];
  const trend = (days) => {
    const report = buildReport(rows, days, now);
    assert.equal(report.trend.bars.reduce((sum, b) => sum + b.spent, 0), report.spent);
    assert.equal(report.trend.bars[0].from, report.from);
    return [report.trend.unit, report.trend.bars.length];
  };
  assert.deepEqual(trend(1), ['day', 1]);
  assert.deepEqual(trend(30), ['day', 30]);
  assert.deepEqual(trend(90), ['week', 13]);
  assert.deepEqual(trend(365), ['month', 13]);
  assert.deepEqual(trend(null), ['year', 8]);
  assert.deepEqual(buildReport(rows, 8, now).trend.bars.map((b) => b.spent), [2, 0, 0, 0, 0, 0, 0, 1]);
});

test('the axis always fits the tallest bar', () => {
  assert.deepEqual([1, 3, 9, 10, 1011, 45000].map(axisTop), [1, 4, 10, 10, 2000, 60000]);
});
