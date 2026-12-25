import { useMemo, useState } from 'react';
import type { Transaction, TransactionDraft, TransactionFilters } from '../../types';
import { EMPTY_FILTERS } from '../../types';
import { SectionCard } from '../ui/SectionCard';
import { TransactionForm } from '../TransactionForm';
import { Filters } from '../Filters';
import { TransactionHistory } from '../TransactionHistory';
import { Modal } from '../ui/Modal';
import { UndoToast } from '../ui/UndoToast';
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

  const handleDelete = (t: Transaction): void => {
    onDelete(t.id);
    setUndo(t);
  };

  const handleUndo = (): void => {
    if (undo) onRestore(undo);
    setUndo(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-gutter-xl items-start">
      <SectionCard title="Add an entry" icon="add_circle" className="min-w-0 lg:sticky lg:top-0">
        <TransactionForm submitLabel="Add entry" onSubmit={onAdd} />
      </SectionCard>

      <SectionCard
        title="History"
        className="min-w-0"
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

      {undo && <UndoToast key={undo.id} message="Entry deleted" onUndo={handleUndo} onClose={() => setUndo(null)} />}
    </div>
  );
}
