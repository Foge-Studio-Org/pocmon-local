import { Icon } from './Icon';

type Accent = 'neutral' | 'lavender' | 'coral' | 'charcoal' | 'success';

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  accent?: Accent;
  hint?: string;
  /** When provided, the card becomes a button (e.g. to open a history popup). */
  onClick?: () => void;
}

/**
 * Summary figure. Variants change only the fill and the icon badge.
 */
const ACCENT: Record<Accent, { card: string; chip: string }> = {
  neutral: {
    card: 'bg-surface-paper text-ink-primary',
    chip: 'bg-mint-cream text-ink-primary',
  },
  lavender: {
    card: 'bg-mint-sage text-ink-primary',
    chip: 'bg-surface-paper text-ink-primary',
  },
  coral: {
    // Expense / outflow.
    card: 'bg-ink-primary text-mint-cream',
    chip: 'bg-mint-cream text-ink-primary',
  },
  charcoal: {
    card: 'bg-ink-primary text-surface-paper',
    chip: 'bg-mint-sage text-ink-primary',
  },
  success: {
    card: 'bg-mint-sage text-ink-primary',
    chip: 'bg-surface-paper text-ink-primary',
  },
};

export function StatCard({
  label,
  value,
  icon,
  accent = 'neutral',
  hint,
  onClick,
}: StatCardProps): JSX.Element {
  const style = ACCENT[accent];
  const base = `press rounded-xl border-2 border-ink-primary shadow-comic p-gutter-xl flex flex-col gap-gutter-md text-left w-full ${style.card}`;

  const inner = (
    <>
      <div className="flex items-center justify-between gap-gutter-md">
        <span className="font-label text-label-md opacity-90">{label}</span>
        <span className={`comic-badge w-9 h-9 shrink-0 ${style.chip}`}>
          <Icon name={icon} className="text-title-md" />
        </span>
      </div>
      <span className="font-mono font-bold text-display-lg-mobile tabular-nums">{value}</span>
      {hint && (
        <span className="font-body text-body-sm opacity-90">{hint}</span>
      )}
      {onClick && (
        <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm opacity-90">
          <Icon name="history" className="text-body-md" />
          View history
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={base}>
        {inner}
      </button>
    );
  }
  return <div className={base}>{inner}</div>;
}
