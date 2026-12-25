import { useLayoutEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Icon } from './ui/Icon';

/**
 * An interactive tour, offered at the end of the welcome. Instead of seeding sample data, it switches the
 * real app to each section (so the background page matches the step), rings the
 * relevant control and invites the user to add their own entry — the forms
 * underneath stay live, so whatever they type is really saved. At the end they
 * choose to keep those entries or start fresh.
 */
interface TourStep {
  /** Nav tab to switch the background to for this step. */
  tab?: string;
  /** `data-tour` key of the element to ring; omit for a centered card. */
  target?: string;
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  {
    tab: 'overview',
    title: 'A look around',
    body: 'A short tour of each section. You can add your own entries as you go.',
  },
  {
    tab: 'overview',
    target: 'overview',
    title: 'Overview',
    body: 'Your current balance, and a calendar of the days you spent nothing.',
  },
  {
    tab: 'transactions',
    target: 'add',
    title: 'Transactions',
    body: 'Record what you receive and what you spend. You can add your first entry now.',
  },
  {
    tab: 'calendar',
    target: 'calendar',
    title: 'Calendar',
    body: 'See what you spent on any day, or choose a future day and set a limit for it.',
  },
  {
    tab: 'goals',
    target: 'goals',
    title: 'Budgets',
    body: 'Set a monthly limit, and see how much to put aside each day for the things you want.',
  },
  {
    tab: 'coach',
    target: 'coach',
    title: 'Money Coach',
    body: 'Tap a question about your spending, budget or savings. Answers come from your own entries.',
  },
  {
    tab: 'profile',
    target: 'profile',
    title: 'Your profile',
    body: 'Your details, badges, dark mode and Google sync.',
  },
  {
    tab: 'overview',
    title: "That's the tour",
    body: 'You can change or delete any entry later from Transactions.',
  },
];

type Side = 'top' | 'bottom' | 'right';
interface Spot {
  rect: { top: number; left: number; width: number; height: number };
  side: Side;
}

const GAP = 14;
const CARD_W = 300;
const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi);

function findTarget(key: string): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`));
  // Profile has one button for phones and one for wider screens; pick the one on screen.
  return els.find((el) => el.offsetParent !== null) ?? null;
}

interface DemoTourProps {
  onKeep: () => void;
  /** Left out when the account had entries before the tour, so the tour cannot delete them. */
  onReset?: () => void;
  onNavigate: (tab: string) => void;
  /** Left out when there are entries that the sample would replace. */
  onLoadSample?: () => void;
}

export function DemoTour({ onKeep, onReset, onNavigate, onLoadSample }: DemoTourProps): JSX.Element {
  const [i, setI] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  const advance = (): void => setI((n) => Math.min(n + 1, STEPS.length - 1));

  // Switch the background page to this step's section.
  useLayoutEffect(() => {
    if (step.tab) onNavigate(step.tab);
  }, [step.tab, onNavigate]);

  // Measure and track the ringed element (after the page has switched).
  useLayoutEffect(() => {
    const key = step.target ?? null;

    const measure = (): void => {
      if (!key) {
        setSpot(null);
        return;
      }
      const el = findTarget(key);
      if (!el) {
        setSpot(null);
        return;
      }
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cx = r.left + r.width / 2;
      // Only the menu at the side of a wide screen leaves room beside it.
      const side: Side = vw >= 768 && cx < vw * 0.35 ? 'right' : r.top > vh * 0.6 ? 'top' : 'bottom';
      setSpot({ rect: { top: r.top, left: r.left, width: r.width, height: r.height }, side });
    };

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step.target]);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  let cardStyle: CSSProperties;
  /** Lines the arrow up with the middle of the ringed element. */
  let arrowStyle: CSSProperties = {};
  if (!spot) {
    cardStyle = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  } else if (spot.side === 'right') {
    const top = clamp(spot.rect.top, 12, vh - 240);
    cardStyle = { left: spot.rect.left + spot.rect.width + GAP, top };
    arrowStyle = { top: clamp(spot.rect.top + spot.rect.height / 2 - top - 14, 12, 180) };
  } else {
    const left = clamp(spot.rect.left + spot.rect.width / 2 - CARD_W / 2, 12, vw - CARD_W - 12);
    arrowStyle = { left: clamp(spot.rect.left + spot.rect.width / 2 - left - 14, 12, CARD_W - 40) };
    cardStyle =
      spot.side === 'bottom'
        ? { top: spot.rect.top + spot.rect.height + GAP, left }
        : { bottom: vh - spot.rect.top + GAP, left };
  }

  const arrow =
    spot &&
    ({
      right: { icon: 'arrow_back', cls: 'left-[-14px]' },
      bottom: { icon: 'arrow_upward', cls: 'top-[-14px]' },
      top: { icon: 'arrow_downward', cls: 'bottom-[-14px]' },
    } as const)[spot.side];

  // Outer layer is click-through so the live forms underneath stay usable; only
  // the card (and the centered-step scrim) capture clicks.
  return (
    <div className="fixed inset-0 z-[70] pointer-events-none" role="dialog" aria-modal="true" aria-label="App tour">
      {spot ? (
        <div
          key="ring" // Its own element, or it would slide in from the corner of the backdrop.
          className="fixed rounded-xl transition-all duration-200"
          style={{
            top: spot.rect.top - 6,
            left: spot.rect.left - 6,
            width: spot.rect.width + 12,
            height: spot.rect.height + 12,
            outline: '3px solid #ffb938',
            boxShadow: '0 0 0 9999px rgb(10 27 69 / 0.35)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-ink-primary/45" />
      )}

      <div
        className="fixed w-[300px] max-w-[calc(100vw-2rem)] comic-card shadow-comic-lg p-gutter-lg flex flex-col gap-gutter-md pointer-events-auto"
        style={cardStyle}
      >
        {arrow && (
          <span style={arrowStyle} className={`absolute ${arrow.cls} comic-badge w-7 h-7 rounded-full bg-mint-sage text-ink-primary`}>
            <Icon name={arrow.icon} className="text-body-md" />
          </span>
        )}

        <div className="flex items-start justify-between gap-gutter-sm">
          <h2 className="font-display text-headline-sm text-ink-primary">{step.title}</h2>
          {!last && (
            <button
              type="button"
              onClick={onKeep}
              className="press font-label text-label-lg px-gutter-xs py-gutter-xs text-ink-secondary hover:text-ink-primary shrink-0"
            >
              Skip tour
            </button>
          )}
        </div>

        <p className="font-body text-body-md text-ink-secondary text-pretty">{step.body}</p>

        {last ? (
          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="press font-label text-label-lg px-gutter-md py-gutter-xs text-ink-secondary hover:text-ink-primary"
              >
                Clear entries
              </button>
            )}
            <button
              type="button"
              onClick={onKeep}
              className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]"
            >
              {onReset ? 'Keep entries' : 'Finish'}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between pt-gutter-xs">
            <span className="font-label text-label-sm text-ink-secondary whitespace-nowrap">
              {i + 1} of {STEPS.length}
            </span>
            <div className="flex items-center gap-gutter-sm">
              {i === 0 && onLoadSample && (
                <button
                  type="button"
                  onClick={() => {
                    onLoadSample();
                    advance();
                  }}
                  className="press font-label text-label-lg whitespace-nowrap px-gutter-xs py-gutter-xs text-ink-secondary hover:text-ink-primary"
                >
                  Sample data
                </button>
              )}
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => setI((n) => Math.max(0, n - 1))}
                  className="press font-label text-label-lg px-gutter-md py-gutter-xs text-ink-secondary hover:text-ink-primary"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={advance}
                className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]"
              >
                Next
                <Icon name="arrow_forward" className="text-title-md" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
