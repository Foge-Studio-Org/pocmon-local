import { useState } from 'react';
import type { FormEvent } from 'react';
import type { FieldErrors, SavingsTarget, TargetPlan } from '../types';
import type { TargetDraft } from '../hooks/useFinanceData';
import { validateGoal, hasErrors } from '../utils/validation';
import type { GoalInput } from '../utils/validation';
import { formatDate, formatINR, todayISO, currencySymbol } from '../utils/format';
import { useUnsavedGuard } from '../utils/native';
import { Icon } from './ui/Icon';
import { UndoToast } from './ui/UndoToast';

interface TargetsPlannerProps {
  plans: TargetPlan[];
  onAdd: (draft: TargetDraft) => void;
  onUpdate: (id: string, draft: TargetDraft) => void;
  onRemove: (id: string) => void;
  onRestore: (target: SavingsTarget) => void;
}

interface TargetForm {
  label: string;
  amount: string;
  date: string;
}

function emptyForm(): TargetForm {
  return { label: '', amount: '', date: '' };
}

export function TargetsPlanner({ plans, onAdd, onUpdate, onRemove, onRestore }: TargetsPlannerProps): JSX.Element {
  const [adding, setAdding] = useState(false);
  const [undo, setUndo] = useState<SavingsTarget | null>(null);

  const totalRemaining = plans.reduce((sum, p) => sum + p.remaining, 0);
  const totalDaily = plans.reduce((sum, p) => sum + p.dailyNeeded, 0);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {plans.length > 1 && totalRemaining > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg bg-ink-primary text-surface-paper border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
          <span className="font-label text-label-md opacity-80">
            All {plans.length} targets
          </span>
          <span className="font-mono text-body-md tabular-nums">
            {formatINR(totalDaily)} a day, {formatINR(totalRemaining)} left
          </span>
        </div>
      )}

      {plans.length === 0 && !adding && (
        <div className="flex flex-col items-center text-center gap-gutter-sm py-gutter-xl">
          <span className="comic-badge rounded-full w-14 h-14 bg-mint-cream text-ink-primary shadow-comic-sm">
            <Icon name="savings" className="text-headline-md" />
          </span>
          <h3 className="font-display text-title-md text-ink-primary">No targets yet</h3>
          <p className="font-body text-body-md text-ink-secondary max-w-xs">
            Add something you are saving for to see how much to put aside each day.
          </p>
        </div>
      )}

      {plans.length > 0 && (
        <ul className="flex flex-col gap-gutter-md">
          {plans.map((plan) => (
            <TargetCard
              key={plan.target.id}
              plan={plan}
              onUpdate={onUpdate}
              onRemove={(id) => {
                onRemove(id);
                setUndo(plan.target);
              }}
            />
          ))}
        </ul>
      )}

      {adding ? (
        <TargetFormBlock
          title="New target"
          initial={emptyForm()}
          submitLabel="Add target"
          onSubmit={(draft) => {
            onAdd(draft);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="comic-btn comic-cta press self-start px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="add" className="text-title-md" />
          Add a target
        </button>
      )}

      {undo && (
        <UndoToast
          key={undo.id}
          message="Target deleted"
          onUndo={() => {
            onRestore(undo);
            setUndo(null);
          }}
          onClose={() => setUndo(null)}
        />
      )}
    </div>
  );
}

interface TargetCardProps {
  plan: TargetPlan;
  onUpdate: (id: string, draft: TargetDraft) => void;
  onRemove: (id: string) => void;
}

function TargetCard({ plan, onUpdate, onRemove }: TargetCardProps): JSX.Element {
  const [editing, setEditing] = useState(false);
  const { target } = plan;

  if (editing) {
    return (
      <li>
        <TargetFormBlock
          title={`Edit ${target.label}`}
          initial={{ label: target.label, amount: String(target.amount), date: target.targetDate }}
          submitLabel="Save target"
          onSubmit={(draft) => {
            onUpdate(target.id, draft);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  const statusLine = plan.reached
    ? 'Your balance covers this target'
    : plan.overdue
      ? `${formatDate(target.targetDate)} has passed, ${formatINR(plan.remaining)} left`
      : plan.daysRemaining === 1
        ? `Due today, ${formatINR(plan.remaining)} left`
        : `By ${formatDate(target.targetDate)}, ${plan.daysRemaining} days left`;

  return (
    <li className="comic-card p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col min-w-0">
          <span className="font-display text-title-md text-ink-primary truncate">{target.label}</span>
          <span className="font-body text-body-sm text-ink-secondary">{statusLine}</span>
        </div>
        {plan.reached ? (
          <span className="comic-badge w-9 h-9 bg-mint-sage text-ink-primary shrink-0">
            <Icon name="check" className="text-title-md" />
          </span>
        ) : (
          <div className="flex flex-col items-end shrink-0">
            <span className="font-headline text-headline-sm tabular-nums text-ink-primary leading-none">
              {formatINR(plan.dailyNeeded)}
            </span>
            <span className="font-label text-label-sm text-ink-secondary">a day</span>
          </div>
        )}
      </div>

      <div
        className="h-3 rounded-full bg-surface-paper border-2 border-ink-primary overflow-hidden"
        role="progressbar"
        aria-valuenow={Math.round(plan.percent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-surface-enter"
          style={{
            width: `${plan.percent}%`,
            backgroundColor: plan.reached ? 'var(--success-color)' : 'var(--progress-primary-color)',
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-sm text-ink-secondary">
        <span className="tabular-nums font-label text-label-md text-ink-primary">
          {formatINR(plan.saved)} of {formatINR(target.amount)}
        </span>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit ${target.label}`}
            className="press inline-flex items-center justify-center rounded-md w-11 h-11 text-ink-secondary hover:bg-light-surface-variant hover:text-light-primary"
          >
            <Icon name="edit" className="text-title-md" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(target.id)}
            aria-label={`Remove ${target.label}`}
            className="press inline-flex items-center justify-center rounded-md w-11 h-11 text-ink-secondary hover:bg-light-error-container hover:text-light-error"
          >
            <Icon name="delete" className="text-title-md" />
          </button>
        </div>
      </div>
    </li>
  );
}

interface TargetFormBlockProps {
  /** Left out where the form already has a heading around it. */
  title?: string;
  initial: TargetForm;
  submitLabel: string;
  cancelLabel?: string;
  onSubmit: (draft: TargetDraft) => void;
  onCancel: () => void;
}

export function TargetFormBlock({
  title,
  initial,
  submitLabel,
  cancelLabel = 'Cancel',
  onSubmit,
  onCancel,
}: TargetFormBlockProps): JSX.Element {
  const [form, setForm] = useState<TargetForm>(initial);
  // Without a title this is the welcome, where Back only puts the app away.
  useUnsavedGuard(Boolean(title) && (form.label !== initial.label || form.amount !== initial.amount || form.date !== initial.date));
  const [errors, setErrors] = useState<FieldErrors<GoalInput>>({});

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const fieldErrors = validateGoal({ targetAmount: form.amount, targetDate: form.date });
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;
    onSubmit({ label: form.label.trim() || 'My target', amount: Number(form.amount), targetDate: form.date });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`flex flex-col gap-gutter-md ${title ? 'rounded-lg bg-mint-cream border-2 border-ink-primary shadow-comic-sm p-gutter-lg' : ''}`}
    >
      {title && <span className="font-label text-label-lg text-ink-primary">{title}</span>}

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-ink-secondary">What are you saving for?</span>
        <input
          type="text"
          value={form.label}
          onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
          placeholder="Headphones"
          maxLength={40}
          className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
        />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-ink-secondary">Target amount ({currencySymbol()})</span>
          <input
            type="number"
            min="0"
            step="1"
            value={form.amount}
            onChange={(e) => {
              setForm((p) => ({ ...p, amount: e.target.value }));
              setErrors((p) => ({ ...p, targetAmount: undefined }));
            }}
            placeholder="2000"
            className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none tabular-nums"
          />
          {errors.targetAmount && (
            <span role="alert" className="font-body text-body-sm text-ink-primary">
              {errors.targetAmount}
            </span>
          )}
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-ink-secondary">Reach it by</span>
          <input
            type="date"
            min={todayISO()}
            value={form.date}
            onChange={(e) => {
              setForm((p) => ({ ...p, date: e.target.value }));
              setErrors((p) => ({ ...p, targetDate: undefined }));
            }}
            className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
          />
          {errors.targetDate && (
            <span role="alert" className="font-body text-body-sm text-ink-primary">
              {errors.targetDate}
            </span>
          )}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <button
          type="submit"
          className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="check" className="text-title-md" />
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
        >
          {cancelLabel}
        </button>
      </div>
    </form>
  );
}
