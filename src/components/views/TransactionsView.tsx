import { useEffect, useMemo, useState } from 'react';
import type { Transaction, TransactionDraft, TransactionFilters } from '../../types';
import { EMPTY_FILTERS } from '../../types';
import { SectionCard } from '../ui/SectionCard';
import { TransactionForm } from '../TransactionForm';
import { Filters } from '../Filters';
import { TransactionHistory } from '../TransactionHistory';
import { Modal } from '../ui/Modal';
import { Icon } from '../ui/Icon';
import { applyFilters, filtersAreActive } from '../../utils/filter';
import { sortTransactions } from '../../utils/stats';

interface TransactionsViewProps {
  transactions: Transaction[];
  onAdd: (draft: TransactionDraft) => void;
  onUpdate: (id: string, draft: TransactionDraft) => void;
  onDelete: (id: string) => void;
  onRestore: (transaction: Transaction) => void;
}

function toDraft(t: Transaction): TransactionDraft {
  return {
    date: t.date,
    type: t.type,
    category: t.category,
    amount: String(t.amount),
    note: t.note ?? '',
  };
}

export function TransactionsView({
  transactions,
  onAdd,
  onUpdate,
  onDelete,
  onRestore,
}: TransactionsViewProps): JSX.Element {
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [undo, setUndo] = useState<Transaction | null>(null);

  const visible = useMemo(() => {
    const sorted = sortTransactions(transactions);
    return applyFilters(sorted, filters);
  }, [transactions, filters]);

  // Auto-dismiss the undo toast.
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const handleDelete = (t: Transaction): void => {
    onDelete(t.id);
    setUndo(t);
  };

  const handleUndo = (): void => {
    if (undo) onRestore(undo);
    setUndo(null);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <SectionCard title="Add an entry" icon="add_circle">
        <TransactionForm submitLabel="Add entry" onSubmit={onAdd} />
      </SectionCard>

      <SectionCard
        title="History"
        icon="receipt"
        action={
          <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">
            {visible.length === transactions.length
              ? `${transactions.length} ${transactions.length === 1 ? 'entry' : 'entries'}`
              : `${visible.length} of ${transactions.length}`}
          </span>
        }
      >
        <Filters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(EMPTY_FILTERS)}
          active={filtersAreActive(filters)}
        />
        <div className="mt-gutter-sm">
          <TransactionHistory
            transactions={visible}
            totalCount={transactions.length}
            onEdit={setEditing}
            onDelete={handleDelete}
          />
        </div>
      </SectionCard>

      {editing && (
        <Modal title="Edit entry" onClose={() => setEditing(null)}>
          <TransactionForm
            initial={toDraft(editing)}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={(draft) => {
              onUpdate(editing.id, draft);
              setEditing(null);
            }}
          />
        </Modal>
      )}

      {undo && (
        <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-40px)] max-w-md">
          <div className="flex items-center justify-between gap-gutter-md rounded-md bg-ink-primary text-surface-paper border-2 border-ink-primary shadow-comic px-gutter-lg py-gutter-md">
            <span className="flex items-center gap-gutter-sm font-body text-body-md">
              <Icon name="delete" className="text-title-md" />
              Entry deleted
            </span>
            <button
              type="button"
              onClick={handleUndo}
              className="press inline-flex items-center gap-gutter-xs rounded-md bg-mint-sage text-ink-primary border-2 border-ink-primary px-gutter-lg py-gutter-xs font-label text-label-md"
            >
              <Icon name="undo" className="text-title-md" />
              Undo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
