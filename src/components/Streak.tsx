import { Icon } from './ui/Icon';
import type { Transaction } from '../types';

interface StreakProps {
  days: number;
  transactions: readonly Transaction[];
}

function isoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function Streak({ days, transactions }: StreakProps): JSX.Element {
  const active = days > 0;
  const spendDates = new Set(
    transactions.filter((transaction) => transaction.type === 'out').map((transaction) => transaction.date),
  );
  const hasSpendingHistory = spendDates.size > 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = isoDate(today);
  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const iso = isoDate(date);
    return { iso, date, noSpend: hasSpendingHistory && !spendDates.has(iso) };
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-gutter-md">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-variant text-light-primary shrink-0">
          <Icon name="local_fire_department" className="text-headline-sm" />
        </span>
        <div className="flex flex-col">
          <span className="font-headline text-headline-md tabular-nums text-light-on-surface">
            {days} {days === 1 ? 'day' : 'days'}
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant">
            {active
              ? 'No-spend streak — keep it going!'
              : 'Spent today. Start a no-spend streak tomorrow.'}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant">
            No-spend activity
          </span>
          <span className="font-mono text-label-sm text-light-on-surface-variant">Last 7 days</span>
        </div>
        <div className="grid grid-cols-7 gap-gutter-sm" aria-label="No-spend activity for the last 7 days">
          {lastSevenDays.map(({ iso, date, noSpend }) => (
            <div key={iso} className="flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date)}
              </span>
              <span
                role="img"
                aria-label={`${iso}: ${
                  !hasSpendingHistory ? 'no spending data' : noSpend ? 'no spending' : 'spending logged'
                }`}
                title={`${iso} · ${
                  !hasSpendingHistory ? 'No spending data' : noSpend ? 'No spending' : 'Spending logged'
                }`}
                className={`h-7 w-full max-w-10 rounded-md border ${
                  noSpend
                    ? 'bg-light-primary border-light-primary'
                    : 'bg-light-surface-variant border-light-outline'
                } ${iso === todayIso ? 'ring-2 ring-light-primary ring-offset-2 ring-offset-light-surface' : ''}`}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-gutter-xs font-label text-label-sm text-light-on-surface-variant">
          <span>{hasSpendingHistory ? 'Spent' : 'No data'}</span>
          <span aria-hidden="true" className="h-3 w-3 rounded-[3px] bg-light-surface-variant" />
          <span aria-hidden="true" className="h-3 w-3 rounded-[3px] bg-light-primary" />
          <span>No spend</span>
        </div>
      </div>
    </div>
  );
}
