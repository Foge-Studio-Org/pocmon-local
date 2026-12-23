import type { FinanceStats, SavingsTarget, Transaction } from '../../types';
import { MoneyCoach } from '../MoneyCoach';

interface CoachViewProps {
  stats: FinanceStats;
  transactions: Transaction[];
  targets: SavingsTarget[];
}

export function CoachView({ stats, transactions, targets }: CoachViewProps): JSX.Element {
  return <MoneyCoach stats={stats} transactions={transactions} targets={targets} />;
}
