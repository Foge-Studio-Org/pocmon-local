import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { FieldErrors, PromiseResult, Transaction } from '../../types';
import { SectionCard } from '../ui/SectionCard';
import { Calendar } from '../Calendar';
import type { DayMarker } from '../Calendar';
import { Icon } from '../ui/Icon';
import { EmptyState } from '../TransactionHistory';
import { CATEGORY_COLORS, onCategory } from '../../utils/palette';
import { noSpendRuns, transactionsOnDate } from '../../utils/stats';
import { validatePromise, hasErrors } from '../../utils/validation';
import { formatINR, formatLongDate, todayISO, currencySymbol } from '../../utils/format';
import { buildMonthGrid, isFutureISO } from '../../utils/calendar';
import { useUnsavedGuard } from '../../utils/native';

/** Received and spent amounts are differentiated in the selected-day details. */
const SPENT_RED = 'var(--chart-spent)';
const RECEIVED_BLUE = 'var(--chart-received)';

interface CalendarViewProps {
  transactions: Transaction[];
  promiseResults: PromiseResult[];
  onSavePromise: (date: string, limit: number) => void;
  onDeletePromise: (id: string) => void;
}

export function CalendarView({
  transactions,
  promiseResults,
  onSavePromise,
  onDeletePromise,
}: CalendarViewProps): JSX.Element {
  const [month, setMonth] = useState<Date>(() => new Date());
  const [selectedIso, setSelectedIso] = useState<string>(() => todayISO());

  const markers = useMemo(() => {
    // One marker per date: whether money moved that day, and the outcome of any
    // keep-up promise. The Calendar turns these into its clean colour scheme.
    const map = new Map<string, DayMarker>();
    for (const t of transactions) {
      const existing = map.get(t.date);
      if (existing) existing.hasActivity = true;
      else map.set(t.date, { hasActivity: true });
    }
    for (const r of promiseResults) {
      const existing = map.get(r.promise.date);
      if (existing) existing.promiseStatus = r.status;
      else map.set(r.promise.date, { hasActivity: false, promiseStatus: r.status });
    }
    const runs = noSpendRuns(transactions);
    const today = todayISO();
    for (const cell of buildMonthGrid(month)) {
      if (cell.iso > today) continue;
      const existing = map.get(cell.iso) ?? { hasActivity: false };
      existing.noSpend = (runs.get(cell.iso) ?? 0) > 0;
      map.set(cell.iso, existing);
    }
    return map;
  }, [month, transactions, promiseResults]);

  const dayTxns = useMemo(
    () =>
      transactionsOnDate(transactions, selectedIso).sort((a, b) => b.createdAt - a.createdAt),
    [transactions, selectedIso],
  );
  const dayIn = dayTxns.reduce((s, t) => (t.type === 'in' ? s + t.amount : s), 0);
  const dayOut = dayTxns.reduce((s, t) => (t.type === 'out' ? s + t.amount : s), 0);

  const dayPromise = promiseResults.find((r) => r.promise.date === selectedIso) ?? null;
  const isFuture = isFutureISO(selectedIso);

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
      <SectionCard title="Calendar" icon="calendar">
        <Calendar
          month={month}
          selectedIso={selectedIso}
          markers={markers}
          onMonthChange={setMonth}
          onSelectDay={setSelectedIso}
        />
      </SectionCard>

      <SectionCard title={formatLongDate(selectedIso)} icon={isFuture ? 'calendar' : 'history'}>
        {isFuture ? (
          <PromiseEditor
            key={selectedIso}
            selectedIso={selectedIso}
            result={dayPromise}
            onSave={onSavePromise}
            onDelete={onDeletePromise}
          />
        ) : (
          <DayDetail
            dayTxns={dayTxns}
            dayIn={dayIn}
            dayOut={dayOut}
            result={dayPromise}
          />
        )}
      </SectionCard>
      </div>
    </div>
  );
}

// ── Future day: keep-up promise ─────────────────────────────────────────────

interface PromiseEditorProps {
  selectedIso: string;
  result: PromiseResult | null;
  onSave: (date: string, limit: number) => void;
  onDelete: (id: string) => void;
}

function PromiseEditor({ selectedIso, result, onSave, onDelete }: PromiseEditorProps): JSX.Element {
  const [limit, setLimit] = useState<string>(result ? String(result.promise.limit) : '');
  const [errors, setErrors] = useState<FieldErrors<{ limit: string }>>({});
  const [justSaved, setJustSaved] = useState(false);
  useUnsavedGuard(!justSaved && limit !== (result ? String(result.promise.limit) : ''));

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const fieldErrors = validatePromise({ limit });
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;
    onSave(selectedIso, Number(limit));
    setJustSaved(true);
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-start gap-gutter-md rounded-lg bg-mint-sage border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
        <span className="comic-badge w-10 h-10 bg-ink-primary text-mint-cream shrink-0">
          <Icon name="promise" className="text-title-md" />
        </span>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-light-on-surface">Set a limit for this day</span>
          <span className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Decide now how much you can spend. Once the day has passed, Pocmon shows whether you
            stayed within it.
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Spending limit ({currencySymbol()})
          </span>
          <div className="comic-input-wrap flex items-center rounded-md bg-surface-paper border-2 border-ink-primary shadow-comic-sm focus-within:bg-mint-cream focus-within:shadow-comic transition-all duration-state-change">
            <span className="pl-gutter-lg font-mono font-bold text-title-md text-ink-primary">{currencySymbol()}</span>
            <input
              type="number"
              min="0"
              step="1"
              value={limit}
              onChange={(e) => {
                setLimit(e.target.value);
                setErrors({});
                setJustSaved(false);
              }}
              placeholder="1000"
              className="w-full bg-transparent px-gutter-sm py-gutter-md font-body text-body-md text-light-on-surface outline-none tabular-nums"
            />
          </div>
          {errors.limit && (
            <span role="alert" className="font-body text-body-sm text-light-error">
              {errors.limit}
            </span>
          )}
        </label>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="submit"
            className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
          >
            <Icon name="check" className="text-title-md" />
            {result ? 'Update limit' : 'Set limit'}
          </button>
          {result && (
            <button
              type="button"
              onClick={() => {
                onDelete(result.promise.id);
                setLimit('');
                setJustSaved(false);
              }}
              className="comic-btn comic-cta-ink press px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
            >
              <Icon name="delete" className="text-title-md" />
              Remove
            </button>
          )}
        </div>

        {justSaved && (
          <p className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-success">
            <Icon name="check_circle" className="text-title-md" />
            Limit saved.
          </p>
        )}
      </form>
    </div>
  );
}

// ── Past / today: history + charts + promise outcome ────────────────────────

interface DayDetailProps {
  dayTxns: Transaction[];
  dayIn: number;
  dayOut: number;
  result: PromiseResult | null;
}

function DayDetail({ dayTxns, dayIn, dayOut, result }: DayDetailProps): JSX.Element {
  return (
    <div className="flex flex-col gap-gutter-lg">
      {result && result.status !== 'pending' && (
        <div
          className={`flex items-start gap-gutter-md rounded-lg border-2 border-ink-primary shadow-comic-sm p-gutter-lg ${
            result.status === 'kept'
              ? 'bg-mint-sage text-ink-primary'
              : 'comic-hatch'
          }`}
        >
          <span className="comic-badge rounded-full w-10 h-10 bg-surface-paper text-ink-primary shrink-0">
            <Icon name={result.status === 'kept' ? 'check_circle' : 'warning'} className="text-title-md" />
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg">
              {result.status === 'kept' ? 'Within your limit' : 'Over your limit'}
            </span>
            <span className="font-body text-body-md text-pretty">
              Limit {formatINR(result.promise.limit)}, spent {formatINR(result.actualSpent)}
              {'.'}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-gutter-md">
        <div className="rounded-lg bg-mint-sage border-2 border-ink-primary shadow-comic-sm p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-ink-primary opacity-90">Received</span>
          <span className="font-mono font-bold text-headline-sm tabular-nums text-ink-primary">
            {formatINR(dayIn)}
          </span>
        </div>
        <div className="rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-ink-secondary opacity-90">Spent</span>
          <span className="font-mono font-bold text-headline-sm tabular-nums" style={{ color: SPENT_RED }}>
            {formatINR(dayOut)}
          </span>
        </div>
      </div>

      {dayTxns.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No entries"
          message="Nothing was received or spent on this day."
        />
      ) : (
        <>
          {(dayOut > 0 || dayIn > 0) && (
            <div className="rounded-lg bg-mint-cream border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
              <DayInOutChart spent={dayOut} received={dayIn} />
            </div>
          )}

          <ul className="flex flex-col gap-gutter-sm">
            {dayTxns.map((t) => {
              const incoming = t.type === 'in';
              return (
                <li
                  key={t.id}
                  className="flex items-center gap-gutter-md comic-card p-gutter-md"
                >
                  <span
                    className="comic-badge w-9 h-9 shrink-0"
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
                    <span className="font-mono text-label-sm text-ink-secondary truncate">
                      {t.category}
                      <span className="sr-only">, </span>
                    </span>
                  </div>
                  <span
                    className="font-mono font-bold text-title-md tabular-nums shrink-0"
                    style={{ color: incoming ? RECEIVED_BLUE : SPENT_RED }}
                  >
                    {incoming ? '+' : '−'}
                    {formatINR(t.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

// ── Money in vs out for a single day ────────────────────────────────────────
const PIE_SIZE = 180;
const PIE_RADIUS = PIE_SIZE / 2 - 2; // leave room for the ink outline
const RING_STROKE = 28;
const RING_RADIUS = (PIE_SIZE - RING_STROKE) / 2;

/** Point on a circle for a fraction of the turn, from 12 o'clock, clockwise. */
function ringPoint(cx: number, cy: number, r: number, frac: number): [number, number] {
  const a = frac * 2 * Math.PI;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}

/** A filled pie wedge path from startFrac to endFrac of the turn. */
function wedgePath(cx: number, cy: number, r: number, startFrac: number, endFrac: number): string {
  const [x0, y0] = ringPoint(cx, cy, r, startFrac);
  const [x1, y1] = ringPoint(cx, cy, r, endFrac);
  const largeArc = endFrac - startFrac > 0.5 ? 1 : 0;
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${largeArc} 1 ${x1} ${y1} Z`;
}

interface DayInOutChartProps {
  spent: number;
  received: number;
}

/**
 * Money in vs out for the selected day. Spent reads red, received reads blue.
 * A single kind of movement shows as a round ring with a centred total; when
 * both happen on the same day the chart is a pie split by amount with a legend.
 */
function DayInOutChart({ spent, received }: DayInOutChartProps): JSX.Element {
  const cx = PIE_SIZE / 2;
  const cy = PIE_SIZE / 2;
  const total = spent + received;
  const spentFrac = total > 0 ? spent / total : 0;

  // Both in the same day → pie split (red spent, blue received) + legend.
  if (spent > 0 && received > 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-gutter-xl items-center">
        <div className="mx-auto" style={{ width: PIE_SIZE, height: PIE_SIZE }}>
          <svg
            width={PIE_SIZE}
            height={PIE_SIZE}
            viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}
            role="img"
            aria-label="Money in versus money out pie chart"
          >
            <path d={wedgePath(cx, cy, PIE_RADIUS, 0, spentFrac)} fill={SPENT_RED}>
              <title>Spent: {formatINR(spent)} ({Math.round(spentFrac * 100)}%)</title>
            </path>
            <path d={wedgePath(cx, cy, PIE_RADIUS, spentFrac, 1)} fill={RECEIVED_BLUE}>
              <title>Received: {formatINR(received)} ({Math.round((1 - spentFrac) * 100)}%)</title>
            </path>
          </svg>
        </div>
        <ul className="flex flex-col gap-gutter-md w-full">
          <LegendRow color={SPENT_RED} label="Spent" amount={spent} pct={spentFrac * 100} />
          <LegendRow color={RECEIVED_BLUE} label="Received" amount={received} pct={(1 - spentFrac) * 100} />
        </ul>
      </div>
    );
  }

  // A single kind of movement → round ring with a centred total.
  const isSpend = spent > 0;
  const color = isSpend ? SPENT_RED : RECEIVED_BLUE;
  return (
    <div className="relative mx-auto" style={{ width: PIE_SIZE, height: PIE_SIZE }}>
      <svg
        width={PIE_SIZE}
        height={PIE_SIZE}
        viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}
        role="img"
        aria-label={isSpend ? 'Money spent ring' : 'Money received ring'}
      >
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          <circle cx={cx} cy={cy} r={RING_RADIUS} fill="none" stroke={color} strokeWidth={RING_STROKE} />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-label text-label-sm text-light-on-surface-variant">
          {isSpend ? 'Spent' : 'Received'}
        </span>
        <span className="font-headline text-title-md tabular-nums" style={{ color }}>
          {formatINR(isSpend ? spent : received)}
        </span>
      </div>
    </div>
  );
}

function LegendRow({
  color,
  label,
  amount,
  pct,
}: {
  color: string;
  label: string;
  amount: number;
  pct: number;
}): JSX.Element {
  return (
    <li className="flex items-center justify-between gap-gutter-sm">
      <span className="flex items-center gap-gutter-sm font-label text-label-md text-light-on-surface min-w-0">
        <span
          className="inline-block w-3.5 h-3.5 rounded-full border-2 border-ink-primary shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="truncate">{label}</span>
        <span className="sr-only">, </span>
      </span>
      <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant whitespace-nowrap shrink-0">
        {formatINR(amount)} ({Math.round(pct)}%)
      </span>
    </li>
  );
}
