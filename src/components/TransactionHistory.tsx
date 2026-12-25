import type { Transaction } from '../types';
import { CATEGORY_COLORS, onCategory } from '../utils/palette';
import { formatDate, formatINR, weekdayShort } from '../utils/format';
import { Icon } from './ui/Icon';

interface TransactionHistoryProps {
  transactions: Transaction[];
  totalCount: number;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionHistory({
  transactions,
  totalCount,
  onEdit,
  onDelete,
}: TransactionHistoryProps): JSX.Element {
  if (totalCount === 0) {
    return (
      <EmptyState
        icon="receipt"
        title="No transactions yet"
        message="Entries you add will appear here."
      />
    );
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon="search"
        title="No matching entries"
        message="Change or reset the filters to see more."
      />
    );
  }

  return (
    <ul className="flex flex-col border-t border-light-outline">
      {transactions.map((t) => {
        const incoming = t.type === 'in';
        return (
          <li
            key={t.id}
            className="flex items-center gap-gutter-sm sm:gap-gutter-md border-b border-light-outline py-gutter-md last:border-0"
          >
            <span
              className="comic-badge w-10 h-10 shrink-0"
              style={{ backgroundColor: CATEGORY_COLORS[t.category], color: onCategory(CATEGORY_COLORS[t.category]) }}
              aria-hidden="true"
            >
              <Icon name={incoming ? 'south_west' : 'north_east'} className="text-title-md" />
            </span>

            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-display text-title-md text-ink-primary break-words">
                {t.note && t.note.length > 0 ? t.note : t.category}
                <span className="sr-only">, </span>
              </span>
              <span className="font-mono text-label-sm text-ink-secondary tabular-nums">
                {t.category}, {weekdayShort(t.date)} {formatDate(t.date)}
                <span className="sr-only">, </span>
              </span>
            </div>

            <span className="font-mono font-bold text-title-md tabular-nums shrink-0 text-ink-primary">
              {incoming ? '+' : '−'}
              {formatINR(t.amount)}
            </span>

            <div className="flex items-center shrink-0 -mr-gutter-sm">
              <button
                type="button"
                onClick={() => onEdit(t)}
                aria-label={`Edit ${t.category} transaction`}
                className="press inline-flex items-center justify-center rounded-md w-9 h-11 text-ink-secondary hover:bg-light-surface-variant hover:text-light-primary"
              >
                <Icon name="edit" className="text-title-md" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(t)}
                aria-label={`Delete ${t.category} transaction`}
                className="press inline-flex items-center justify-center rounded-md w-9 h-11 text-ink-secondary hover:bg-light-error-container hover:text-light-error"
              >
                <Icon name="delete" className="text-title-md" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface EmptyStateProps {
  icon: string;
  title: string;
  message: string;
}

export function EmptyState({ icon, title, message }: EmptyStateProps): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm py-section text-center">
      <span className="comic-badge rounded-full w-14 h-14 bg-mint-cream text-ink-primary shadow-comic-sm">
        <Icon name={icon} className="text-headline-md" />
      </span>
      <h3 className="font-display text-title-md text-ink-primary">{title}</h3>
      <p className="font-body text-body-md text-ink-secondary max-w-xs">{message}</p>
    </div>
  );
}
