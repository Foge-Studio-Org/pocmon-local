import type { BudgetSettings, FinanceStats, SavingsTarget } from '../../types';
import type { TargetDraft } from '../../hooks/useFinanceData';
import { SectionCard } from '../ui/SectionCard';
import { Budget } from '../Budget';
import { TargetsPlanner } from '../TargetsPlanner';
import { computeTargetPlans } from '../../utils/stats';
import { useMemo } from 'react';

interface GoalsViewProps {
  stats: FinanceStats;
  budget: BudgetSettings | null;
  onSaveBudget: (budget: BudgetSettings) => void;
  targets: SavingsTarget[];
  onAddTarget: (draft: TargetDraft) => void;
  onUpdateTarget: (id: string, draft: TargetDraft) => void;
  onRemoveTarget: (id: string) => void;
}

export function GoalsView({
  stats,
  budget,
  onSaveBudget,
  targets,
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
      <SectionCard title="Monthly budget" icon="bank">
        <Budget budget={budget} status={stats.budget} onSave={onSaveBudget} />
      </SectionCard>

      <SectionCard title="Savings targets" icon="savings">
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
