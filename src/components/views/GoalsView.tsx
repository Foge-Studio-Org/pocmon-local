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
  onSaveBudget: (budget: BudgetSettings | null) => void;
  targets: SavingsTarget[];
  onAddTarget: (draft: TargetDraft) => void;
  onUpdateTarget: (id: string, draft: TargetDraft) => void;
  onRemoveTarget: (id: string) => void;
  onRestoreTarget: (target: SavingsTarget) => void;
}

export function GoalsView({
  stats,
  budget,
  onSaveBudget,
  targets,
  onAddTarget,
  onUpdateTarget,
  onRemoveTarget,
  onRestoreTarget,
}: GoalsViewProps): JSX.Element {
  const plans = useMemo(
    () => computeTargetPlans(targets, stats.currentBalance),
    [targets, stats.currentBalance],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-gutter-xl items-start">
      <SectionCard title="Monthly budget" icon="bank">
        <Budget budget={budget} status={stats.budget} onSave={onSaveBudget} onRemove={() => onSaveBudget(null)} />
      </SectionCard>

      <SectionCard title="Savings targets" icon="savings">
        <TargetsPlanner
          plans={plans}
          onAdd={onAddTarget}
          onUpdate={onUpdateTarget}
          onRemove={onRemoveTarget}
          onRestore={onRestoreTarget}
        />
      </SectionCard>
    </div>
  );
}
