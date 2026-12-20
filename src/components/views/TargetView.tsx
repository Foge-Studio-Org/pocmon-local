import { useMemo } from 'react';
import type { FinanceStats, SavingsTarget } from '../../types';
import type { TargetDraft } from '../../hooks/useFinanceData';
import { SectionCard } from '../ui/SectionCard';
import { StatCard } from '../ui/StatCard';
import { Charts } from '../Charts';
import { TargetsPlanner } from '../TargetsPlanner';
import { EmptyState } from '../TransactionHistory';
import { computeTargetPlans } from '../../utils/stats';
import { formatINR } from '../../utils/format';

interface TargetViewProps {
  stats: FinanceStats;
  targets: SavingsTarget[];
  onAddTarget: (draft: TargetDraft) => void;
  onUpdateTarget: (id: string, draft: TargetDraft) => void;
  onRemoveTarget: (id: string) => void;
}

export function TargetView({
  stats,
  targets,
  onAddTarget,
  onUpdateTarget,
  onRemoveTarget,
}: TargetViewProps): JSX.Element {
  const plans = useMemo(
    () => computeTargetPlans(targets, stats.currentBalance),
    [targets, stats.currentBalance],
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-gutter-xl items-start">
        <SectionCard title="Daily savings plan" icon="savings">
          <TargetsPlanner
            plans={plans}
            onAdd={onAddTarget}
            onUpdate={onUpdateTarget}
            onRemove={onRemoveTarget}
          />
        </SectionCard>

        <div className="flex flex-col gap-gutter-xl">
          <StatCard
            label="Current balance"
            value={formatINR(stats.currentBalance)}
            icon="account_balance_wallet"
            accent="charcoal"
            hint="Shared across your targets, soonest deadline first"
          />

          <SectionCard title="Spending by category" icon="donut_large">
            {stats.totalOut > 0 ? (
              <Charts breakdown={stats.categoryBreakdown} totalOut={stats.totalOut} />
            ) : (
              <EmptyState
                icon="donut_large"
                title="No spending yet"
                message="Log an expense to see where your money goes — every bit you don't spend goes toward your targets."
              />
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
