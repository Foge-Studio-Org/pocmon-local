import { useMemo } from 'react';
import type { Transaction } from '../types';
import { CATEGORY_COLORS, onCategory } from '../utils/palette';
import { formatDate, formatINR, weekdayShort } from '../utils/format';
import { sortTransactions } from '../utils/stats';
import { Modal } from './ui/Modal';
import { Icon } from './ui/Icon';
import { EmptyState } from './TransactionHistory';

interface TransactionListModalProps {
  title: string;
  /** Pre-filtered transactions to list (sorted newest-first inside). */
  transactions: Transaction[];
  /** Label for the footer total, e.g. "Total spent". */
  totalLabel: string;
  total: number;
  emptyMessage: string;
  onClose: () => void;
}

/** Read-only popup listing the transactions behind a KPI tile. */
export function TransactionListModal({
  title,
  transactions,
  totalLabel,
  total,
  emptyMessage,
  onClose,
}: TransactionListModalProps): JSX.Element {
  const sorted = useMemo(() => sortTransactions(transactions), [transactions]);

  return (
    <Modal title={title} onClose={onClose}>
      {sorted.length === 0 ? (
        <EmptyState icon="receipt_long" title="Nothing here yet" message={emptyMessage} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-gutter-md rounded-lg bg-mint-cream border-2 border-ink-primary shadow-comic-sm px-gutter-lg py-gutter-md">
            <span className="font-label text-label-md uppercase tracking-wide text-ink-secondary">
              {totalLabel}
            </span>
            <span className="font-mono font-bold text-headline-sm tabular-nums text-ink-primary">
              {formatINR(total)}
            </span>
          </div>

          <ul className="flex flex-col gap-gutter-sm">
            {sorted.map((t) => {
              const incoming = t.type === 'in';
              const color = CATEGORY_COLORS[t.category];
              return (
                <li key={t.id} className="flex items-center gap-gutter-md comic-card p-gutter-md">
                  <span
                    className="comic-badge w-9 h-9 shrink-0"
                    style={{ backgroundColor: color, color: onCategory(color) }}
                    aria-hidden="true"
                  >
                    <Icon name={incoming ? 'south_west' : 'north_east'} className="text-title-md" />
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-display text-title-md text-ink-primary truncate">
                      {t.note && t.note.length > 0 ? t.note : t.category}
                    </span>
                    <span className="font-mono text-label-sm text-ink-secondary truncate tabular-nums">
                      {t.category} · {weekdayShort(t.date)} {formatDate(t.date)}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-title-md tabular-nums shrink-0 text-ink-primary">
                    {incoming ? '+' : '−'}
                    {formatINR(t.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Modal>
  );
}
