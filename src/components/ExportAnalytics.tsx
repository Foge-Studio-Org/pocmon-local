import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Transaction } from '../types';
import { downloadFile } from '../utils/download';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { buildReport, reportToCsv } from '../utils/report';
import { Icon } from './ui/Icon';

const PERIODS: { label: string; days: number | null }[] = [
  { label: 'Today', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 90 days', days: 90 },
  { label: 'Lifetime', days: null },
];
const CUSTOM = 'Custom';
const MAX_DAYS = 3650;

export function ExportAnalytics({ transactions }: { transactions: Transaction[] }): JSX.Element {
  const [choice, setChoice] = useState('Last 30 days');
  const [customDays, setCustomDays] = useState('');

  const custom = choice === CUSTOM;
  const count = Number(customDays);
  const customValid = Number.isInteger(count) && count >= 1 && count <= MAX_DAYS;
  const days = custom ? count : PERIODS.find((p) => p.label === choice)?.days ?? null;
  const ready = !custom || customValid;
  const today = todayISO();
  const report = useMemo(
    () => (ready ? buildReport(transactions, days) : null),
    // `today` moves the period along when the app stays open past midnight.
    [transactions, days, ready, today],
  );
  const empty = report?.entries.length === 0;

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!report || empty) return;
    const period = custom ? `Last ${count} ${count === 1 ? 'day' : 'days'}` : choice;
    const name = `pocmon-${period.toLowerCase().replace(/ /g, '-')}-${today}.csv`;
    downloadFile(name, reportToCsv(report, period), 'text/csv;charset=utf-8');
  };

  let summary = `Enter a whole number from 1 to ${MAX_DAYS}.`;
  if (report && empty) summary = 'There are no entries in this period.';
  else if (report) {
    const range = report.from === report.to ? formatDate(report.from) : `${formatDate(report.from)} to ${formatDate(report.to)}`;
    summary = `${range}: ${formatINR(report.received)} received, ${formatINR(report.spent)} spent, ${report.entries.length} ${report.entries.length === 1 ? 'entry' : 'entries'}.`;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
      <p className="font-body text-body-md text-ink-secondary text-pretty">
        Download your totals, spending by category and entries as a file for Excel or Google Sheets.
      </p>
      <div role="group" aria-label="Period" className="flex flex-wrap gap-gutter-sm">
        {[...PERIODS.map((p) => p.label), CUSTOM].map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={choice === label}
            onClick={() => setChoice(label)}
            className={`press rounded-md border px-3 py-gutter-sm min-h-[44px] font-label text-label-md ${
              choice === label
                ? 'border-light-primary bg-light-primary text-light-on-primary'
                : 'border-light-outline text-ink-secondary hover:text-light-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {custom && (
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-ink-secondary">Number of days, counting today</span>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={MAX_DAYS}
            step="1"
            value={customDays}
            onChange={(e) => setCustomDays(e.target.value)}
            aria-invalid={customDays !== '' && !customValid}
            placeholder="45"
            className="w-full sm:max-w-[220px] rounded-md px-gutter-lg py-gutter-md font-body text-body-md outline-none tabular-nums"
          />
        </label>
      )}
      <p role="status" className="font-body text-body-sm text-ink-secondary">
        {summary}
      </p>
      <button
        type="submit"
        disabled={!report || empty}
        className="comic-btn comic-cta press self-start px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
      >
        <Icon name="arrow_downward" className="text-title-md" />
        Export analytics
      </button>
    </form>
  );
}
