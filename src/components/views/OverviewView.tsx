import { useMemo, useState } from 'react';
import type { FinanceStats, SavingsGoal, Transaction } from '../../types';
import { StatCard } from '../ui/StatCard';
import { SectionCard } from '../ui/SectionCard';
import { Charts } from '../Charts';
import { GoalTracker } from '../GoalTracker';
import { Streak } from '../Streak';
import { TransactionListModal } from '../TransactionListModal';
import { formatINR, parseISODate, todayISO, toISODate } from '../../utils/format';

type KpiKey = 'balance' | 'in' | 'out';
type RangeKey = '24h' | '7d' | '30d' | '3m' | '1y' | 'all' | 'custom';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: '24h', label: 'Recent 24 hours' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '3m', label: 'Last 3 months' },
  { key: '1y', label: 'Last 1 year' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom range' },
];

interface OverviewViewProps {
  stats: FinanceStats;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  onSaveGoal: (goal: SavingsGoal) => void;
}

const KPI_META: Record<
  KpiKey,
  { title: string; totalLabel: string; empty: string; filter: (t: Transaction) => boolean }
> = {
  balance: {
    title: 'All transactions',
    totalLabel: 'Net balance change',
    empty: 'Log money in or out to build your history.',
    filter: () => true,
  },
  in: {
    title: 'Money received',
    totalLabel: 'Total received',
    empty: 'No income logged yet.',
    filter: (t) => t.type === 'in',
  },
  out: {
    title: 'Money spent',
    totalLabel: 'Total spent',
    empty: 'No spending logged yet.',
    filter: (t) => t.type === 'out',
  },
};

function offsetDate(iso: string, days: number): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function comparisonHint(current: number, previous: number, label: string): string {
  if (previous === 0) {
    return current === 0 ? 'No change from previous period' : 'New activity vs previous period';
  }
  const change = ((current - previous) / Math.abs(previous)) * 100;
  const direction = change > 0 ? '↑' : change < 0 ? '↓' : '→';
  return `${direction} ${Math.round(Math.abs(change))}% vs previous ${label}`;
}

export function OverviewView({ stats, transactions, goal, onSaveGoal }: OverviewViewProps): JSX.Element {
  const [open, setOpen] = useState<KpiKey | null>(null);
  const [rangeKey, setRangeKey] = useState<RangeKey>('7d');
  const [customFrom, setCustomFrom] = useState(() => offsetDate(todayISO(), -6));
  const [customTo, setCustomTo] = useState(todayISO);

  const range = useMemo(() => {
    const today = todayISO();
    let from = today;
    let to = today;
    let allTime = false;

    switch (rangeKey) {
      case '24h':
        break;
      case '7d':
        from = offsetDate(today, -6);
        break;
      case '30d':
        from = offsetDate(today, -29);
        break;
      case '3m': {
        const current = new Date();
        const target = new Date(current.getFullYear(), current.getMonth() - 3, 1);
        target.setDate(Math.min(current.getDate(), new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()));
        const start = target;
        from = toISODate(start);
        break;
      }
      case '1y': {
        const current = new Date();
        const start = new Date(current.getFullYear() - 1, current.getMonth(), 1);
        start.setDate(Math.min(current.getDate(), new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()));
        from = toISODate(start);
        break;
      }
      case 'all':
        from = transactions.reduce(
          (earliest, transaction) => (transaction.date < earliest ? transaction.date : earliest),
          today,
        );
        to = transactions.reduce(
          (latest, transaction) => (transaction.date > latest ? transaction.date : latest),
          today,
        );
        allTime = true;
        break;
      case 'custom':
        from = customFrom;
        to = customTo;
        break;
    }

    const fromDate = parseISODate(from);
    const toDate = parseISODate(to);
    const days =
      fromDate && toDate && from <= to
        ? Math.round((toDate.getTime() - fromDate.getTime()) / 86_400_000) + 1
        : 0;
    const valid = days > 0;
    return {
      from,
      to,
      valid,
      allTime,
      days,
      previousFrom: valid && !allTime ? offsetDate(from, -days) : '',
      previousTo: valid && !allTime ? offsetDate(from, -1) : '',
    };
  }, [rangeKey, customFrom, customTo, transactions]);

  const rangeTransactions = useMemo(
    () =>
      range.valid
      ? transactions.filter((transaction) => transaction.date >= range.from && transaction.date <= range.to)
        : [],
    [range, transactions],
  );
  const previousTransactions = useMemo(
    () =>
      range.valid && !range.allTime
      ? transactions.filter(
          (transaction) =>
            transaction.date >= range.previousFrom && transaction.date <= range.previousTo,
        )
        : [],
    [range, transactions],
  );

  const summary = useMemo(() => {
    const totals = (items: Transaction[]) => ({
      received: items.reduce((total, transaction) => total + (transaction.type === 'in' ? transaction.amount : 0), 0),
      spent: items.reduce((total, transaction) => total + (transaction.type === 'out' ? transaction.amount : 0), 0),
    });
    const currentTotals = totals(rangeTransactions);
    const previousTotals = totals(previousTransactions);
    const balance = currentTotals.received - currentTotals.spent;
    const previousBalance = previousTotals.received - previousTotals.spent;

    return {
      balance,
      received: currentTotals.received,
      spent: currentTotals.spent,
      balanceHint: range.allTime
        ? 'Across all time'
        : comparisonHint(balance, previousBalance, `${range.days} days`),
      receivedHint: range.allTime
        ? 'Across all time'
        : comparisonHint(currentTotals.received, previousTotals.received, `${range.days} days`),
      spentHint: range.allTime
        ? 'Across all time'
        : comparisonHint(currentTotals.spent, previousTotals.spent, `${range.days} days`),
    };
  }, [range, rangeTransactions, previousTransactions]);

  const meta = open ? KPI_META[open] : null;
  const filtered = useMemo(
    () => (meta ? rangeTransactions.filter(meta.filter) : []),
    [meta, rangeTransactions],
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs max-w-sm">
          <span className="font-label text-label-md text-ink-secondary">Time range</span>
          <select
            value={rangeKey}
            onChange={(event) => {
              const selected = RANGES.find((item) => item.key === event.target.value);
              if (selected) setRangeKey(selected.key);
            }}
            className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
          >
            {RANGES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {rangeKey === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md max-w-xl">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-ink-secondary">From</span>
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(event) => setCustomFrom(event.target.value)}
                className="w-full px-gutter-md py-gutter-sm"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-ink-secondary">To</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(event) => setCustomTo(event.target.value)}
                className="w-full px-gutter-md py-gutter-sm"
              />
            </label>
          </div>
        )}
        {!range.valid && (
          <p role="alert" className="font-body text-body-sm text-light-error">
            Choose a valid date range.
          </p>
        )}
      </div>

      {/* Summary metrics — tap to see the transactions behind each figure */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
        <StatCard
          label="Current balance in pocket"
          value={formatINR(summary.balance)}
          icon="account_balance_wallet"
          accent="charcoal"
          hint={summary.balanceHint}
          onClick={() => setOpen('balance')}
        />
        <StatCard
          label="Money received"
          value={formatINR(summary.received)}
          icon="south_west"
          accent="success"
          hint={summary.receivedHint}
          onClick={() => setOpen('in')}
        />
        <StatCard
          label="Money spent"
          value={formatINR(summary.spent)}
          icon="north_east"
          accent="coral"
          hint={summary.spentHint}
          onClick={() => setOpen('out')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-gutter-xl items-start">
        <SectionCard title="Spending by category" icon="donut_large">
          <Charts breakdown={stats.categoryBreakdown} totalOut={stats.totalOut} />
        </SectionCard>

        <SectionCard title="Savings goal" icon="savings">
          <GoalTracker goal={goal} progress={stats.goal} onSave={onSaveGoal} />
        </SectionCard>
      </div>

      <SectionCard title="No-spend streak" icon="local_fire_department">
        <Streak days={stats.noSpendStreak} transactions={transactions} />
      </SectionCard>

      {meta && (
        <TransactionListModal
          title={meta.title}
          transactions={filtered}
          totalLabel={meta.totalLabel}
          total={open === 'balance' ? summary.balance : open === 'in' ? summary.received : summary.spent}
          emptyMessage={meta.empty}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
