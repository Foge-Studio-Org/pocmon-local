import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { categoriesForType } from '../types';
import type { FieldErrors, TransactionCategory, TransactionDraft, TransactionType } from '../types';
import { validateTransaction, hasErrors } from '../utils/validation';
import { todayISO, currencySymbol } from '../utils/format';
import { useUnsavedGuard } from '../utils/native';
import { Icon } from './ui/Icon';

interface TransactionFormProps {
  initial?: TransactionDraft;
  submitLabel: string;
  onSubmit: (draft: TransactionDraft) => void;
  onCancel?: () => void;
}

/** A blank transaction draft — module-local so the file only exports the
 *  component, keeping React Fast Refresh working during development. */
function emptyDraft(): TransactionDraft {
  return { date: todayISO(), type: 'out', category: 'Food', amount: '', note: '' };
}

export function TransactionForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: TransactionFormProps): JSX.Element {
  const [draft, setDraft] = useState<TransactionDraft>(initial ?? emptyDraft());
  const [errors, setErrors] = useState<FieldErrors<TransactionDraft>>({});

  useUnsavedGuard(
    initial
      ? (Object.keys(initial) as (keyof TransactionDraft)[]).some((field) => draft[field] !== initial[field])
      : Boolean(draft.amount || draft.note),
  );

  const set = <K extends keyof TransactionDraft>(field: K, value: TransactionDraft[K]): void => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  // Switching money in/out swaps the available categories; snap to the first
  // valid one if the current category doesn't belong to the new type.
  const changeType = (type: TransactionType): void => {
    const allowed = categoriesForType(type);
    setDraft((prev) => ({
      ...prev,
      type,
      category: (allowed as readonly string[]).includes(prev.category) ? prev.category : allowed[0],
    }));
    setErrors((prev) => ({ ...prev, type: undefined, category: undefined }));
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    // New entries are stamped with today's date automatically; edits keep theirs.
    const stamped = initial ? draft : { ...draft, date: todayISO() };
    const fieldErrors = validateTransaction(stamped);
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;
    onSubmit(stamped);
    if (!initial) setDraft(emptyDraft());
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
      {/* Type toggle */}
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-ink-secondary">Type</span>
        <div className="grid grid-cols-2 gap-gutter-xs rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-1">
          {(
            [
              { value: 'in', label: 'Received', icon: 'south_west' },
              { value: 'out', label: 'Spent', icon: 'north_east' },
            ] as { value: TransactionType; label: string; icon: string }[]
          ).map((option) => {
            const active = draft.type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => changeType(option.value)}
                className={`press inline-flex items-center justify-center gap-gutter-sm rounded py-gutter-sm min-h-[44px] font-label text-label-lg ${
                  active
                    ? option.value === 'in'
                      ? 'bg-mint-sage text-ink-primary border-2 border-ink-primary'
                      : 'bg-ink-primary text-mint-cream border-2 border-ink-primary'
                    : 'text-ink-secondary border-2 border-transparent hover:bg-mint-cream'
                }`}
              >
                <Icon name={option.icon} className="text-title-md" />
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount — date is set automatically to today on save. */}
      <Field label={`Amount (${currencySymbol()})`} error={errors.amount} htmlFor="txn-amount">
        <div className="comic-input-wrap flex items-center rounded-md bg-surface-paper border-2 border-ink-primary shadow-comic-sm focus-within:bg-mint-cream focus-within:shadow-comic transition-all duration-state-change">
          <span className="pl-gutter-lg font-mono font-bold text-title-md text-ink-primary">{currencySymbol()}</span>
          <input
            id="txn-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={draft.amount}
            onChange={(e) => set('amount', e.target.value)}
            aria-invalid={Boolean(errors.amount)}
            placeholder="0"
            className="w-full bg-transparent px-gutter-sm py-gutter-md font-mono text-body-md text-ink-primary outline-none tabular-nums"
          />
        </div>
      </Field>

      {/* Category */}
      <Field label="Category" error={errors.category} htmlFor="txn-category">
        <select
          id="txn-category"
          value={draft.category}
          onChange={(e) => set('category', e.target.value as TransactionCategory)}
          className="w-full rounded-md bg-light-surface-container-lowest px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary transition-colors duration-state-change"
        >
          {categoriesForType(draft.type).map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </Field>

      {/* Note */}
      <Field label="Note (optional)" htmlFor="txn-note">
        <input
          id="txn-note"
          type="text"
          value={draft.note}
          maxLength={120}
          onChange={(e) => set('note', e.target.value)}
          placeholder={draft.type === 'in' ? 'e.g. Pocket money' : 'e.g. Canteen lunch'}
          className="w-full rounded-md bg-light-surface-container-lowest px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary transition-colors duration-state-change"
        />
      </Field>

      <div className="flex items-center gap-gutter-md">
        <button
          type="submit"
          className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="check" className="text-title-md" />
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, error, children }: FieldProps): JSX.Element {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={htmlFor} className="font-label text-label-md text-light-on-surface-variant">
        {label}
      </label>
      {children}
      {error && (
        <p role="alert" className="font-body text-body-sm text-light-error">
          {error}
        </p>
      )}
    </div>
  );
}

