import { useState } from 'react';
import type { FormEvent } from 'react';
import type { BudgetSettings, BudgetState, BudgetStatus, FieldErrors } from '../types';
import { validateBudget, hasErrors } from '../utils/validation';
import type { BudgetInput } from '../utils/validation';
import { currencySymbol, formatINR } from '../utils/format';
import { useUnsavedGuard } from '../utils/native';
import { Icon } from './ui/Icon';

interface BudgetProps {
  budget: BudgetSettings | null;
  status: BudgetStatus;
  onSave: (budget: BudgetSettings) => void;
  /** Shows "Remove" while an existing budget is edited. */
  onRemove?: () => void;
  /** Shows "Skip for now" beside the save button. */
  onSkip?: () => void;
}

const STATE_META: Record<BudgetState, { label: string; bar: string; chip: string; icon: string }> =
  {
    safe: {
      label: 'On track',
      bar: 'bg-light-primary',
      chip: 'bg-mint-sage text-ink-primary border-2 border-ink-primary',
      icon: 'check_circle',
    },
    warning: {
      label: 'Near limit',
      bar: 'bg-warning',
      chip: 'bg-ink-secondary text-surface-paper border-2 border-ink-primary',
      icon: 'history',
    },
    exceeded: {
      label: 'Over budget',
      bar: 'bg-light-error',
      chip: 'comic-hatch border-2 border-ink-primary',
      icon: 'warning',
    },
    unset: { label: '', bar: '', chip: '', icon: '' },
  };

export function Budget({ budget, status, onSave, onRemove, onSkip }: BudgetProps): JSX.Element {
  const [editing, setEditing] = useState(!budget);
  const [input, setInput] = useState<BudgetInput>({
    monthlyLimit: budget ? String(budget.monthlyLimit) : '',
  });
  const [errors, setErrors] = useState<FieldErrors<BudgetInput>>({});
  // In the welcome, which has the skip button, Back only puts the app away.
  useUnsavedGuard(editing && !onSkip && input.monthlyLimit !== (budget ? String(budget.monthlyLimit) : ''));

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const fieldErrors = validateBudget(input);
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;
    onSave({ monthlyLimit: Number(input.monthlyLimit) });
    setEditing(false);
  };

  const meta = STATE_META[status.state];
  const width = Math.min(100, status.percent);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {status.configured && (
        <div className="flex flex-col gap-gutter-md rounded-lg bg-mint-cream border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Spent this month
              </span>
              <span className="font-headline text-headline-md tabular-nums text-light-on-surface">
                {formatINR(status.spentThisMonth)}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-gutter-xs font-label text-label-md ${meta.chip}`}
            >
              <Icon name={meta.icon} className="text-body-md" />
              {status.state === 'exceeded' && Math.round(status.remaining * 100) >= 0
                ? 'Limit reached'
                : meta.label}
            </span>
          </div>

          <div className="h-4 rounded-full bg-surface-paper border-2 border-ink-primary overflow-hidden">
            <div
              className={`h-full transition-all duration-surface-enter ${meta.bar}`}
              style={{ width: `${width}%` }}
            />
          </div>

          <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant">
            <span className="tabular-nums">{Math.round(status.percent)}% of {formatINR(status.monthlyLimit)}</span>
            <span className="tabular-nums">
              {status.remaining >= 0
                ? `${formatINR(status.remaining)} left`
                : `${formatINR(-status.remaining)} over`}
            </span>
          </div>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Monthly spending limit ({currencySymbol()})
            </span>
            <input
              type="number"
              min="0"
              step="1"
              value={input.monthlyLimit}
              onChange={(e) => {
                setInput({ monthlyLimit: e.target.value });
                setErrors({});
              }}
              placeholder="4000"
              className="rounded-md bg-light-surface-container-lowest px-gutter-lg py-gutter-md font-body text-body-md outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary tabular-nums"
            />
            {errors.monthlyLimit && (
              <span role="alert" className="font-body text-body-sm text-light-error">
                {errors.monthlyLimit}
              </span>
            )}
          </label>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="submit"
              className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="check" className="text-title-md" />
              Save budget
            </button>
            {(budget || onSkip) && (
              <button
                type="button"
                onClick={onSkip ?? (() => setEditing(false))}
                className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
              >
                {onSkip ? 'Skip for now' : 'Cancel'}
              </button>
            )}
            {budget && onRemove && (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  setInput({ monthlyLimit: '' });
                  setErrors({});
                }}
                className="comic-btn comic-cta-ink press px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
              >
                <Icon name="delete" className="text-title-md" />
                Remove
              </button>
            )}
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="comic-btn press self-start bg-surface-paper px-gutter-lg py-gutter-sm text-label-md min-h-[44px]"
        >
          <Icon name="edit" className="text-title-md" />
          Update budget
        </button>
      )}
    </div>
  );
}
