// Run with `npm test`. Covers which entries an export includes and what goes in the file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('.') && !/\.\w+$/.test(name) ? (name === '../types' ? '../types/index.ts' : `${name}.ts`) : name, context),
});
const { buildReport, reportToCsv } = await import('../src/utils/report.ts');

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

test('the file keeps notes intact and never lets one run as a formula', () => {
  const rows = [
    row('2026-12-24', 10.1, { note: 'tea, "large"' }),
    row('2026-12-23', 20.2, { note: '=HYPERLINK("x")' }),
    row('2026-12-22', 50, { type: 'in', category: 'Pocket Money' }),
  ];
  const csv = reportToCsv(buildReport(rows, 7, now), 'Last 7 days');
  assert.ok(csv.includes('Money spent,30.3\r\n'));
  assert.ok(csv.includes('Received minus spent,19.7\r\n'));
  assert.ok(csv.includes('2026-12-24,Spent,Food,10.1,"tea, ""large"""\r\n'));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
});
