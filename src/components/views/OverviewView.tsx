import { useMemo, useState } from 'react';
import type { FinanceStats, SavingsGoal, Transaction } from '../../types';
import { StatCard } from '../ui/StatCard';
import { SectionCard } from '../ui/SectionCard';
import { Charts } from '../Charts';
import { GoalTracker } from '../GoalTracker';
import { Streak } from '../Streak';
import { TransactionListModal } from '../TransactionListModal';
import { formatINR } from '../../utils/format';

type KpiKey = 'balance' | 'in' | 'out';

interface OverviewViewProps {
  stats: FinanceStats;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  onSaveGoal: (goal: SavingsGoal) => void;
}

const KPI_META: Record<
  KpiKey,
  { title: string; totalLabel: string; empty: string; filter: (t: Transaction) => boolean; total: (s: FinanceStats) => number }
> = {
  balance: {
    title: 'All transactions',
    totalLabel: 'Current balance',
    empty: 'Log money in or out to build your history.',
    filter: () => true,
    total: (s) => s.currentBalance,
  },
  in: {
    title: 'Money received',
    totalLabel: 'Total received',
    empty: 'No income logged yet.',
    filter: (t) => t.type === 'in',
    total: (s) => s.totalIn,
  },
  out: {
    title: 'Money spent',
    totalLabel: 'Total spent',
    empty: 'No spending logged yet.',
    filter: (t) => t.type === 'out',
    total: (s) => s.totalOut,
  },
};

export function OverviewView({ stats, transactions, goal, onSaveGoal }: OverviewViewProps): JSX.Element {
  const [open, setOpen] = useState<KpiKey | null>(null);

  const meta = open ? KPI_META[open] : null;
  const filtered = useMemo(
    () => (meta ? transactions.filter(meta.filter) : []),
    [meta, transactions],
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Summary metrics — tap to see the transactions behind each figure */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
        <StatCard
          label="Current balance in pocket"
          value={formatINR(stats.currentBalance)}
          icon="account_balance_wallet"
          accent="charcoal"
          onClick={() => setOpen('balance')}
        />
        <StatCard
          label="Money received"
          value={formatINR(stats.totalIn)}
          icon="south_west"
          accent="success"
          onClick={() => setOpen('in')}
        />
        <StatCard
          label="Money spent"
          value={formatINR(stats.totalOut)}
          icon="north_east"
          accent="coral"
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
        <Streak days={stats.noSpendStreak} />
      </SectionCard>

      {meta && (
        <TransactionListModal
          title={meta.title}
          transactions={filtered}
          totalLabel={meta.totalLabel}
          total={meta.total(stats)}
          emptyMessage={meta.empty}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
