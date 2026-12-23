import type { BudgetSettings, FinanceStats, SavingsTarget, Transaction } from '../../types';
import type { TargetDraft } from '../../hooks/useFinanceData';
import { SectionCard } from '../ui/SectionCard';
import { Budget } from '../Budget';
import { Streak } from '../Streak';
import { TargetsPlanner } from '../TargetsPlanner';
import { computeTargetPlans } from '../../utils/stats';
import { useMemo } from 'react';

interface GoalsViewProps {
  stats: FinanceStats;
  budget: BudgetSettings | null;
  onSaveBudget: (budget: BudgetSettings) => void;
  targets: SavingsTarget[];
  transactions: Transaction[];
  onAddTarget: (draft: TargetDraft) => void;
  onUpdateTarget: (id: string, draft: TargetDraft) => void;
  onRemoveTarget: (id: string) => void;
}

export function GoalsView({
  stats,
  budget,
  onSaveBudget,
  targets,
  transactions,
  onAddTarget,
  onUpdateTarget,
  onRemoveTarget,
}: GoalsViewProps): JSX.Element {
  const plans = useMemo(
    () => computeTargetPlans(targets, stats.currentBalance),
    [targets, stats.currentBalance],
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
        <SectionCard title="Monthly budget" icon="account_balance">
          <Budget budget={budget} status={stats.budget} onSave={onSaveBudget} />
        </SectionCard>

        <SectionCard title="No-spend streak" icon="local_fire_department">
          <Streak days={stats.noSpendStreak} transactions={transactions} />
        </SectionCard>
      </div>

      <SectionCard title="Daily savings plan" icon="savings">
        <TargetsPlanner
          plans={plans}
          onAdd={onAddTarget}
          onUpdate={onUpdateTarget}
          onRemove={onRemoveTarget}
        />
      </SectionCard>
    </div>
  );
}
