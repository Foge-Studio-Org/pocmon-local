import type { BudgetSettings, FinanceStats } from '../../types';
import { SectionCard } from '../ui/SectionCard';
import { Budget } from '../Budget';
import { Streak } from '../Streak';
import { Badges } from '../Badges';

interface GoalsViewProps {
  stats: FinanceStats;
  budget: BudgetSettings | null;
  onSaveBudget: (budget: BudgetSettings) => void;
}

export function GoalsView({ stats, budget, onSaveBudget }: GoalsViewProps): JSX.Element {
  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
        <SectionCard title="Monthly budget" icon="account_balance">
          <Budget budget={budget} status={stats.budget} onSave={onSaveBudget} />
        </SectionCard>

        <SectionCard title="No-spend streak" icon="local_fire_department">
          <Streak days={stats.noSpendStreak} />
        </SectionCard>
      </div>

      <SectionCard title="Milestones & badges" icon="military_tech">
        <Badges badges={stats.badges} />
      </SectionCard>
    </div>
  );
}
