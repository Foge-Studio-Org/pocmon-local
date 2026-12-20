import { useCallback, useEffect, useState } from 'react';
import type { Transaction } from '../types';
import { runPythonCoach } from '../utils/pyCoach';
import type { CoachOutput } from '../utils/pyCoach';
import { formatINR } from '../utils/format';
import { Icon } from './ui/Icon';

interface MoneyCoachProps {
  transactions: Transaction[];
}

type Status = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Money coach powered by real Python (Pyodide) running in the browser. It
 * reads an editable CSV of case scenarios (public/coach/coach_rules.csv) and
 * returns the advice for whichever scenarios match the student's ledger.
 */
export function MoneyCoach({ transactions }: MoneyCoachProps): JSX.Element {
  const [status, setStatus] = useState<Status>('idle');
  const [output, setOutput] = useState<CoachOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (): Promise<void> => {
    setStatus('loading');
    setError(null);
    try {
      const result = await runPythonCoach(transactions);
      setOutput(result);
      setStatus('ready');
    } catch {
      setError(
        "Couldn't analyze your spending. The coach needs an internet connection the first time it runs. Check your connection and try again.",
      );
      setStatus('error');
    }
  }, [transactions]);

  // Run once on mount. Re-running after edits is a manual button so we don't
  // re-crunch on every keystroke elsewhere.
  useEffect(() => {
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        <span className="comic-badge w-10 h-10 bg-ink-primary text-mint-cream shrink-0">
          <Icon name="psychology" className="text-title-md" />
        </span>
        <button
          type="button"
          onClick={() => void run()}
          disabled={status === 'loading'}
          className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px] disabled:opacity-60"
        >
          <Icon
            name={status === 'loading' ? 'progress_activity' : 'insights'}
            className={`text-title-md ${status === 'loading' ? 'animate-spin' : ''}`}
          />
          {status === 'loading' ? 'Analyzing…' : 'Analyze my spending'}
        </button>
      </div>

      {status === 'loading' && !output && (
        <div
          role="status"
          aria-label="Analyzing your spending"
          className="flex items-center justify-center rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-gutter-2xl"
        >
          <Icon name="progress_activity" className="text-headline-lg text-ink-primary animate-spin" />
        </div>
      )}

      {status === 'error' && error && (
        <div className="flex items-start gap-gutter-md rounded-lg bg-ink-primary text-mint-cream border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
          <Icon name="error" className="text-headline-sm shrink-0" />
          <p className="font-body text-body-md text-pretty">{error}</p>
        </div>
      )}

      {output && (
        <>
          <Metrics output={output} transactions={transactions} />

          {output.tips.length === 0 ? (
            <div className="flex items-center gap-gutter-md rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-gutter-lg">
              <span className="comic-badge w-10 h-10 bg-mint-sage text-ink-primary shrink-0">
                <Icon name="check_circle" className="text-title-md" />
              </span>
              <p className="font-body text-body-md text-ink-secondary">
                No scenarios triggered — nothing needs your attention right now. Keep logging and
                re-run anytime.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {output.tips.map((tip) => (
                <li
                  key={tip.id}
                  className="flex items-start gap-gutter-md rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-gutter-lg"
                >
                  <span className="comic-badge w-10 h-10 bg-ink-primary text-mint-cream shrink-0">
                    <Icon name="lightbulb" className="text-title-md" />
                  </span>
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-display text-title-md text-ink-primary">{tip.title}</span>
                    <span className="font-body text-body-md text-ink-secondary text-pretty">
                      {tip.message}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Metrics({ output, transactions }: { output: CoachOutput; transactions: Transaction[] }): JSX.Element {
  const m = output.metrics;
  // Mean monthly spend: total outgoings spread over the months that have any
  // activity (so a single busy month isn't diluted by empty ones).
  let totalOut = 0;
  const months = new Set<string>();
  for (const t of transactions) {
    months.add(t.date.slice(0, 7)); // YYYY-MM
    if (t.type === 'out') totalOut += t.amount;
  }
  const monthAvg = totalOut / Math.max(months.size, 1);
  const cells: { label: string; value: string }[] = [
    { label: 'Balance', value: formatINR(m.balance) },
    { label: 'Avg monthly spend', value: formatINR(monthAvg) },
    { label: 'Entries', value: String(m.transaction_count) },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
      {cells.map((c) => (
        <div
          key={c.label}
          className="rounded-lg bg-mint-cream border-2 border-ink-primary shadow-comic-sm p-gutter-md flex flex-col gap-gutter-xs"
        >
          <span className="font-label text-label-sm uppercase tracking-wide text-ink-secondary">
            {c.label}
          </span>
          <span className="font-mono font-bold text-title-md tabular-nums text-ink-primary">
            {c.value}
          </span>
        </div>
      ))}
    </div>
  );
}
