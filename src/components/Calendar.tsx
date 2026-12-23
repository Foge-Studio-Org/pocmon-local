import type { PromiseStatus } from '../types';
import { buildMonthGrid, WEEKDAY_INITIALS, addMonths } from '../utils/calendar';
import { formatMonthYear, todayISO } from '../utils/format';
import { Icon } from './ui/Icon';

export interface DayMarker {
  /** The day has at least one logged transaction. */
  hasActivity: boolean;
  /** No money-out transaction was logged on this day. */
  noSpend?: boolean;
  /** Status of a keep-up promise on the day, if any. */
  promiseStatus?: PromiseStatus;
}

interface CalendarProps {
  month: Date;
  selectedIso: string;
  markers: Map<string, DayMarker>;
  onMonthChange: (month: Date) => void;
  onSelectDay: (iso: string) => void;
}

/**
 * One clear treatment per day. Promise outcome (when present) owns the cell;
 * otherwise a plain activity wash shows money moved. Each treatment maps 1:1 to
 * a legend swatch below, so nothing is ambiguous.
 */
type Fill = PromiseStatus | 'noSpend' | 'activity' | null;

const FILL_CLASS: Record<Exclude<Fill, null>, string> = {
  kept: 'promise-kept border',
  broken: 'bg-light-error text-light-on-error border border-light-error',
  pending: 'bg-surface-paper text-ink-primary border-2 border-dashed border-ink-secondary',
  noSpend: 'bg-light-primary text-light-on-primary border border-light-primary',
  activity: 'bg-light-surface-container text-light-on-surface border border-light-outline',
};

export function Calendar({
  month,
  selectedIso,
  markers,
  onMonthChange,
  onSelectDay,
}: CalendarProps): JSX.Element {
  const cells = buildMonthGrid(month);

  const goToday = (): void => {
    onMonthChange(new Date());
    onSelectDay(todayISO());
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-md">
        <h3 className="font-display text-headline-sm text-ink-primary">{formatMonthYear(month)}</h3>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => onMonthChange(addMonths(month, -1))}
            className="press comic-badge rounded-full w-9 h-9 bg-surface-paper text-ink-primary shadow-comic-sm"
          >
            <Icon name="chevron_left" className="text-title-md" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="comic-btn press bg-surface-paper px-gutter-md py-gutter-xs text-label-md"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => onMonthChange(addMonths(month, 1))}
            className="press comic-badge rounded-full w-9 h-9 bg-surface-paper text-ink-primary shadow-comic-sm"
          >
            <Icon name="chevron_right" className="text-title-md" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-gutter-xs">
        {WEEKDAY_INITIALS.map((d, i) => (
          <span
            key={`${d}-${i}`}
            className="text-center font-label text-label-sm text-ink-secondary py-gutter-xs"
          >
            {d}
          </span>
        ))}

        {cells.map((cell) => {
          const marker = markers.get(cell.iso);
          const selected = cell.iso === selectedIso;
          const fill: Fill =
            marker?.promiseStatus ??
            (marker?.noSpend ? 'noSpend' : marker?.hasActivity ? 'activity' : null);

          const toneClass = fill
            ? FILL_CLASS[fill]
            : cell.inCurrentMonth
              ? 'text-ink-primary hover:bg-mint-cream'
              : 'text-ink-secondary/40 hover:bg-mint-cream/60';

          // Today / selected get an ink ring; selected adds an offset so it
          // reads as the stronger of the two.
          const ringClass = selected
            ? 'ring-2 ring-ink-primary ring-offset-2 ring-offset-surface-paper'
            : cell.isToday
              ? 'ring-2 ring-ink-primary'
              : '';

          return (
            <button
              key={cell.iso}
              type="button"
              aria-pressed={selected}
              aria-label={`${cell.iso}${marker?.noSpend ? ', no spending' : ''}`}
              onClick={() => onSelectDay(cell.iso)}
              className={`flex items-center justify-center aspect-square rounded-lg font-label text-label-md tabular-nums transition-colors duration-state-change ${toneClass} ${ringClass}`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-md font-body text-body-sm text-ink-secondary">
        <LegendSwatch className="bg-light-primary border border-light-primary" label="No spend" />
        <LegendSwatch className="bg-light-surface-container border border-light-outline" label="Activity logged" />
        <LegendSwatch className="bg-surface-paper border-2 border-dashed border-ink-secondary" label="Promise pending" />
        <LegendSwatch className="promise-kept border" label="Promise kept" />
        <LegendSwatch className="bg-light-error border border-light-error" label="Promise broken" />
      </div>
    </div>
  );
}

function LegendSwatch({ className, label }: { className: string; label: string }): JSX.Element {
  return (
    <span className="inline-flex items-center gap-gutter-xs">
      <span className={`block w-4 h-4 rounded ${className}`} />
      {label}
    </span>
  );
}
