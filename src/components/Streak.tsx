import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import type { Transaction } from '../types';
import { noSpendRuns, spentOnDate } from '../utils/stats';
import { formatINR, formatLongDate, parseISODate, toISODate, todayISO } from '../utils/format';

const WEEKS = 53;
const WEEKDAYS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
const monthShort = new Intl.DateTimeFormat('en-IN', { month: 'short' });

/** Shade 0 is a day with spending; 1 to 4 deepen as the run gets longer. */
function shade(run: number): number {
  if (run === 0) return 0;
  if (run === 1) return 1;
  if (run <= 3) return 2;
  return run <= 6 ? 3 : 4;
}

function shiftISO(iso: string, days: number): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

const dayCount = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;

/** A year of days, one square each, shaded by consecutive days without spending. */
export function Streak({ transactions }: { transactions: readonly Transaction[] }): JSX.Element {
  const today = todayISO();
  const [selected, setSelected] = useState(today);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const runs = useMemo(() => noSpendRuns(transactions), [transactions, today]);

  const { days, months } = useMemo(() => {
    const start = shiftISO(today, -(WEEKS - 1) * 7 - (parseISODate(today)?.getDay() ?? 0));
    const list: string[] = [];
    for (let iso = start; iso <= today; iso = shiftISO(iso, 1)) list.push(iso);
    // Label a column when a new month starts in it. The last column has no room.
    const labels = list.flatMap((iso, i) => {
      const column = Math.floor(i / 7) + 1;
      const date = parseISODate(iso);
      return date && date.getDate() === 1 && column < WEEKS
        ? [{ iso, column, label: monthShort.format(date) }]
        : [];
    });
    return { days: list, months: labels };
  }, [today]);

  const current = runs.get(today) ?? 0;
  const longest = Math.max(0, ...runs.values());
  const total = days.filter((iso) => (runs.get(iso) ?? 0) > 0).length;

  // The latest weeks matter most, so narrow screens open at the right-hand end.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, []);

  const select = (iso: string): void => {
    if (iso < days[0] || iso > today) return;
    setSelected(iso);
    scrollerRef.current
      ?.querySelector(`[data-day="${iso}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    const iso = (event.target as HTMLElement).dataset.day;
    if (iso) setSelected(iso);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    select(shiftISO(selected, step));
  };

  const selectedRun = runs.get(selected);
  const detail =
    selectedRun === undefined
      ? 'Before your first expense'
      : selectedRun === 0
        ? `${formatINR(spentOnDate(transactions, selected))} spent`
        : selectedRun === 1
          ? 'No spending'
          : `No spending, day ${selectedRun} in a row`;

  return (
    <div className="streak flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-x-gutter-xl gap-y-gutter-md">
        <div>
          <p className="font-headline text-headline-lg-mobile tabular-nums text-light-on-surface">
            {dayCount(current)}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {runs.size === 0
              ? 'Your streak starts after your first expense'
              : current === 0
                ? 'You spent today. A new streak can start tomorrow'
                : 'Current streak'}
          </p>
        </div>
        <dl className="flex gap-gutter-xl font-body text-body-sm text-light-on-surface-variant">
          <div className="flex flex-col-reverse">
            <dt>Longest</dt>
            <dd className="font-headline text-title-md tabular-nums text-light-on-surface">{dayCount(longest)}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt>Past year</dt>
            <dd className="font-headline text-title-md tabular-nums text-light-on-surface">{dayCount(total)}</dd>
          </div>
        </dl>
      </div>

      <div className="streak-calendar">
        <div className="streak-weekdays" aria-hidden="true">
          {WEEKDAYS.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
        <div ref={scrollerRef} className="streak-scroller">
          <div className="streak-months" aria-hidden="true">
            {months.map((month) => (
              <span key={month.iso} style={{ gridColumnStart: month.column }}>
                {month.label}
              </span>
            ))}
          </div>
          <div
            className="streak-days"
            role="group"
            tabIndex={0}
            aria-label={`No-spend days over the past year: ${total}. Use the arrow keys to read each day.`}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
          >
            {days.map((iso) => {
              const run = runs.get(iso);
              return (
                <span
                  key={iso}
                  data-day={iso}
                  data-shade={run === undefined ? undefined : shade(run)}
                  data-selected={iso === selected || undefined}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-gutter-xl gap-y-gutter-sm font-body text-body-sm text-light-on-surface-variant">
        <p aria-live="polite">
          <span className="font-label text-light-on-surface">{formatLongDate(selected)}</span>
          <br />
          {detail}
        </p>
        <div className="streak-legend">
          <span data-shade={0} />
          Spent
          <span data-shade={1} className="ml-gutter-md" />
          <span data-shade={2} />
          <span data-shade={3} />
          <span data-shade={4} />
          1 to 7+ days in a row
        </div>
      </div>
    </div>
  );
}
