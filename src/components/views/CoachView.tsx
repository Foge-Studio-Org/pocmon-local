import type { FinanceStats, Transaction } from '../../types';
import { SectionCard } from '../ui/SectionCard';
import { MoneyCoach } from '../MoneyCoach';
import { Streak } from '../Streak';

interface CoachViewProps {
  stats: FinanceStats;
  transactions: Transaction[];
}

export function CoachView({ stats, transactions }: CoachViewProps): JSX.Element {
  return (
    <div className="flex flex-col gap-gutter-xl">
      <SectionCard title="Money coach" icon="psychology">
        <MoneyCoach transactions={transactions} />
      </SectionCard>

      <SectionCard title="Momentum" icon="trending_up">
        <Streak days={stats.noSpendStreak} />
      </SectionCard>
    </div>
  );
}
