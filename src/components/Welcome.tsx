import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode, RefObject } from 'react';
import type { Badge, BudgetSettings, FinanceStats, SavingsTarget, TransactionDraft, UserAccount } from '../types';
import type { TargetDraft } from '../hooks/useFinanceData';
import { computeTargetPlans } from '../utils/stats';
import { currencySymbol, formatINR, formatMonthYear, parseISODate, todayISO } from '../utils/format';
import { dayNote, firstNameOf } from '../utils/greeting';
import { validateTransaction } from '../utils/validation';
import { Budget } from './Budget';
import { TargetFormBlock } from './TargetsPlanner';
import { Coin } from './ui/Coin';
import { Dither } from './ui/Dither';
import { Icon } from './ui/Icon';

interface WelcomeProps {
  user: UserAccount;
  stats: FinanceStats;
  budget: BudgetSettings | null;
  targets: SavingsTarget[];
  onAddMoney: (draft: TransactionDraft) => void;
  onSaveBudget: (budget: BudgetSettings) => void;
  onAddTarget: (draft: TargetDraft) => void;
  onDone: () => void;
  onTour: () => void;
}

const MONEY = 0;
const BUDGET = 1;
const TARGET = 2;
const BADGE = 3;

/** Opens over the app for a new account: the money they have, a budget, a first target, and a badge with their name. */
export function Welcome({ user, stats, budget, targets, onAddMoney, onSaveBudget, onAddTarget, onDone, onTour }: WelcomeProps): JSX.Element {
  const hasTarget = targets.length > 0;
  // Someone who reloads part-way, or brings entries from an email account, continues where they are.
  const hasMoney = stats.transactionCount > 0;
  const [step, setStep] = useState(
    !hasMoney && !budget && !hasTarget ? MONEY : !budget ? BUDGET : !hasTarget ? TARGET : BADGE,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const firstName = firstNameOf(user.name);
  const joined = user.joined ? parseISODate(user.joined) : null;
  const plan = hasTarget ? computeTargetPlans(targets, stats.currentBalance)[0] : null;
  const alsoEarned = stats.badges.filter((b: Badge) => b.unlocked && b.id !== 'new-user').map((b) => b.label);

  // Bring the step that just opened into view, for the keyboard and screen readers too.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (step !== MONEY) heading.current?.closest('li')?.scrollIntoView({ block: 'start' });
  }, [step]);

  const afterMoney = (): void => setStep(!budget ? BUDGET : !hasTarget ? TARGET : BADGE);
  const afterBudget = (): void => setStep(hasTarget ? BADGE : TARGET);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-ink-primary/60 sm:p-gutter-xl"
    >
      <div className="comic-card shadow-comic-lg w-full sm:max-w-[480px] max-h-[94dvh] overflow-y-auto mw-scroll">
        <header className="relative overflow-hidden bg-electric-cobalt text-white px-5 py-gutter-lg sm:p-gutter-xl">
          <Dither pattern="waves" colors={['#0a55f0', '#0950e2', '#0746cb']} dotSize={2} speed={0.4} />
          <h2 id="welcome-title" className="relative font-display text-headline-lg-mobile break-words">
            Welcome, {firstName}
          </h2>
          <p className="relative mt-gutter-xs font-body text-body-md">Let’s make Pocmon yours.</p>
        </header>

        <ol className="px-5 sm:px-gutter-xl">
          <Step
            icon="purse"
            title="Money in hand"
            note={
              step === MONEY
                ? 'Count your cash and what is in your bank or wallet apps. Your balance starts from here.'
                : hasMoney
                  ? `You start with ${formatINR(stats.currentBalance)}.`
                  : `You start with ${formatINR(0)}. Add money when you receive it.`
            }
            open={step === MONEY}
            done={step > MONEY && hasMoney}
            heading={heading}
          >
            <MoneyForm
              onSave={(draft) => {
                onAddMoney(draft);
                afterMoney();
              }}
              onSkip={afterMoney}
            />
          </Step>

          <Step
            icon="budget"
            title="Budget of the month"
            note={
              step <= BUDGET
                ? 'Choose what you want to spend in a month. We’ll warn you before you reach it.'
                : budget
                  ? `${formatINR(budget.monthlyLimit)}. ${dayNote(stats)}`
                  : 'Skipped. You can set it in Budget.'
            }
            open={step === BUDGET}
            done={step > BUDGET && Boolean(budget)}
            heading={heading}
          >
            <Budget
              budget={null}
              status={stats.budget}
              onSave={(next) => {
                onSaveBudget(next);
                afterBudget();
              }}
              onSkip={afterBudget}
            />
          </Step>

          <Step
            icon="flag"
            title="Your first target"
            note={
              step <= TARGET
                ? 'Pick one thing you want, and we’ll work out what to put aside each day.'
                : plan
                  ? `${plan.target.label}, ${plan.reached ? 'and your money in hand already covers it' : plan.dailyNeeded > 0 ? `${formatINR(plan.dailyNeeded)} a day` : formatINR(plan.target.amount)}.`
                  : 'Skipped. You can add one in Budget.'
            }
            open={step === TARGET}
            done={step > TARGET && hasTarget}
            heading={heading}
          >
            <TargetFormBlock
              initial={{ label: '', amount: '', date: '' }}
              submitLabel="Add target"
              cancelLabel="Skip for now"
              onSubmit={(draft) => {
                onAddTarget(draft);
                setStep(BADGE);
              }}
              onCancel={() => setStep(BADGE)}
            />
          </Step>

          <Step
            icon="medal"
            title="Your new user badge"
            note={step === BADGE ? '' : 'Made with your name on it.'}
            open={step === BADGE}
            done={false}
            heading={heading}
          >
            <div className="flex flex-col items-center text-center gap-gutter-md">
              <div className="coin-strike">
                <Coin name={firstName} detail={joined ? formatMonthYear(joined) : 'New user'} className="w-44 h-44" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-display text-headline-sm text-ink-primary break-words">This one is yours, {firstName}</p>
                <p className="font-body text-body-md text-ink-secondary text-pretty">
                  It has your name on it, and it stays in your profile.
                  {alsoEarned.length > 0 &&
                    ` You also earned ${alsoEarned.length > 2 ? `${alsoEarned.length} more badges` : alsoEarned.join(' and ')}.`}
                </p>
              </div>
              <div className="mt-gutter-sm flex flex-row-reverse flex-wrap justify-center gap-gutter-sm">
                <button type="button" onClick={onDone} className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]">
                  Open Pocmon
                </button>
                <button type="button" onClick={onTour} className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]">
                  Show me around
                </button>
              </div>
            </div>
          </Step>
        </ol>
      </div>
    </div>
  );
}

function MoneyForm({ onSave, onSkip }: { onSave: (draft: TransactionDraft) => void; onSkip: () => void }): JSX.Element {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    // Nothing to record: the balance starts at zero anyway.
    if (amount.trim() && Number(amount) === 0) {
      onSkip();
      return;
    }
    const draft: TransactionDraft = { date: todayISO(), type: 'in', category: 'Other', amount, note: 'Money in hand' };
    const problem = validateTransaction(draft).amount;
    setError(problem);
    if (!problem) onSave(draft);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-ink-secondary">Money you have now ({currencySymbol()})</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(undefined);
          }}
          placeholder="1500"
          className="rounded-md px-gutter-lg py-gutter-md font-body text-body-md outline-none tabular-nums"
        />
        {error && (
          <span role="alert" className="font-body text-body-sm text-light-error">
            {error}
          </span>
        )}
      </label>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <button type="submit" className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]">
          <Icon name="check" className="text-title-md" />
          Save amount
        </button>
        <button type="button" onClick={onSkip} className="comic-btn press px-gutter-lg py-gutter-md text-label-md min-h-[44px]">
          Skip for now
        </button>
      </div>
    </form>
  );
}

interface StepProps {
  icon: string;
  title: string;
  note: string;
  open: boolean;
  done: boolean;
  heading: RefObject<HTMLHeadingElement>;
  children: ReactNode;
}

function Step({ icon, title, note, open, done, heading, children }: StepProps): JSX.Element {
  return (
    <li aria-current={open ? 'step' : undefined} className={`border-b border-light-outline last:border-b-0 ${open ? 'py-gutter-lg' : 'py-gutter-md'}`}>
      <div className="flex items-start gap-gutter-md">
        <Icon
          name={done ? 'check_circle' : icon}
          className={`text-headline-sm ${open || done ? 'text-light-primary' : 'text-ink-secondary'}`}
        />
        <div className="min-w-0">
          <h3 ref={open ? heading : undefined} tabIndex={open ? -1 : undefined} className="font-display text-title-md text-ink-primary outline-none">
            {title}
          </h3>
          {note && <p className="font-body text-body-sm text-ink-secondary text-pretty break-words">{note}</p>}
        </div>
      </div>
      {open && <div className="mt-gutter-lg">{children}</div>}
    </li>
  );
}
