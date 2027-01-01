import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Badge, FinanceData, UserAccount } from '../types';
import type { UseAuth } from '../hooks/useAuth';
import { useBannerAdVisibility } from '../hooks/useBannerAdVisibility';
import { useFinanceData } from '../hooks/useFinanceData';
import { useFinanceStats } from '../hooks/useFinanceStats';
import { LegalPage, useLegalPage } from './LegalPage';
import { currencyForCountry } from '../utils/currency';
import { setActiveCurrency, formatINR } from '../utils/format';
import { dayNote, firstNameOf, greeting } from '../utils/greeting';
import { hasFinanceData } from '../utils/merge';
import { leaveApp, matchSystemBars, useBackButton, useKeyboardOpen } from '../utils/native';
import { loadSeenBadges, saveSeenBadges } from '../utils/storage';
import { TransactionsView } from './views/TransactionsView';
import { CalendarView } from './views/CalendarView';
import { GoalsView } from './views/GoalsView';
import { CoachView } from './views/CoachView';
import { ProfileView } from './views/ProfileView';
import { LoadingScreen } from './LoadingScreen';
import { NotificationPrompt } from './NotificationPrompt';
import { BadgeEarned } from './BadgeEarned';
import { DemoTour } from './DemoTour';
import { Welcome } from './Welcome';
import { ExportAnalytics } from './ExportAnalytics';
import { Streak } from './Streak';
import { SectionCard } from './ui/SectionCard';
import { Dither } from './ui/Dither';
import { Icon } from './ui/Icon';
import { useSystemNotifications } from '../hooks/useSystemNotifications';

type NavKey = 'overview' | 'transactions' | 'calendar' | 'goals' | 'coach' | 'profile';
type Theme = 'light' | 'dark';

/** The Overview greets the person instead. */
const PAGE_META: Record<Exclude<NavKey, 'overview'>, { title: string; subtitle: string }> = {
  transactions: { title: 'Transactions', subtitle: 'Add, edit and search your entries' },
  calendar: { title: 'Calendar', subtitle: 'Review past days and set limits for future ones' },
  goals: { title: 'Budgets', subtitle: 'Your monthly limit and savings targets' },
  coach: { title: 'Money Coach', subtitle: 'Answers from your own entries' },
  profile: { title: 'Profile', subtitle: 'Your details, badges and account' },
};

interface AppShellProps {
  user: UserAccount;
  auth: UseAuth;
  /** Set for a new account: the welcome, then the tour if they want it, open over the app. */
  onWelcomed?: () => void;
}

export function AppShell({ user, auth, onWelcomed }: AppShellProps): JSX.Element {
  // Money is shown in the user's currency, derived from their country. Set it
  // before any child formats a value so the first paint uses the right symbol.
  setActiveCurrency(currencyForCountry(user.country));

  const data = useFinanceData(user);
  const stats = useFinanceStats(data.transactions, data.goal, data.budget, data.promises, data.targets);
  const [active, setActive] = useState<NavKey>('overview');
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem('pocmon.theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const legal = useLegalPage();

  const financeData: FinanceData = {
    transactions: data.transactions,
    goal: data.goal,
    budget: data.budget,
    promises: data.promises,
    targets: data.targets,
  };
  const isEmpty = !hasFinanceData(financeData);
  // The tour may replace or clear only what was added during the tour itself.
  const [tour, setTour] = useState<{ beganEmpty: boolean } | null>(null);

  const isNew = Boolean(onWelcomed);
  const [earned, setEarned] = useState<Badge[]>([]);
  const closeEarned = useCallback((): void => setEarned([]), []);
  useEffect(() => {
    if (isNew || data.loading) return;
    const unlocked = stats.badges.filter((b) => b.unlocked);
    const seen = loadSeenBadges(user.id);
    // Without a record, these were earned before it was kept or during the welcome.
    const fresh = seen ? unlocked.filter((b) => !seen.includes(b.id)) : [];
    if (seen && fresh.length === 0) return;
    const saved = saveSeenBadges(user.id, [...(seen ?? []), ...(seen ? fresh : unlocked).map((b) => b.id)]);
    // Unsaved, the same badge would come up again after every change.
    if (saved && fresh.length > 0) setEarned((prev) => [...prev, ...fresh]);
  }, [data.loading, isNew, stats.badges, user.id]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    void matchSystemBars(theme === 'dark');
    try {
      localStorage.setItem('pocmon.theme', theme);
    } catch {
      // The theme still applies for this session when storage is unavailable.
    }
  }, [theme]);

  // State-derived events (a broken promise, a no-spend streak, a budget nearly
  // spent) auto-fire to the device's notification centre; a first-run prompt
  // asks for permission.
  const notifyAlerts = useMemo(
    () => stats.alerts.filter((a) => ['promise-broken', 'streak', 'balance', 'budget'].includes(a.id)),
    [stats.alerts],
  );
  const { permission, request } = useSystemNotifications(notifyAlerts, !data.loading);

  // The welcome and the tour cover the app, so there Back leaves it too.
  useBackButton(() => (active === 'overview' || isNew ? leaveApp() : setActive('overview')));

  const keyboardOpen = useKeyboardOpen();
  useBannerAdVisibility({ screen: active, covered: isNew || data.loading || legal.page !== null, keyboardOpen });

  // Keyboard shortcut: "N" jumps to the quick-add (Transactions) screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const el = e.target as HTMLElement | null;
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
      if (!typing && (e.key === 'n' || e.key === 'N')) setActive('transactions');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Wait for the user's data to load from local storage before painting, so
  // cards don't flash empty then fill in.
  if (data.loading) {
    return <LoadingScreen theme={theme} />;
  }

  if (legal.page) {
    return (
      <LegalPage
        page={legal.page}
        onBack={legal.close}
        onNavigate={legal.open}
      />
    );
  }

  const moneyAlerts = stats.alerts.filter((a) => a.id === 'balance' || a.id === 'budget');

  const renderView = (): JSX.Element => {
    switch (active) {
      case 'transactions':
        return (
          <TransactionsView
            transactions={data.transactions}
            onAdd={data.addTransaction}
            onUpdate={data.updateTransaction}
            onDelete={data.deleteTransaction}
            onRestore={data.restoreTransaction}
          />
        );
      case 'calendar':
        return (
          <CalendarView
            transactions={data.transactions}
            promiseResults={stats.promiseResults}
            onSavePromise={data.savePromise}
            onDeletePromise={data.deletePromise}
          />
        );
      case 'goals':
        return (
          <GoalsView
            stats={stats}
            budget={data.budget}
            onSaveBudget={data.setBudget}
            targets={data.targets}
            onAddTarget={data.addTarget}
            onUpdateTarget={data.updateTarget}
            onRemoveTarget={data.removeTarget}
            onRestoreTarget={data.restoreTarget}
          />
        );
      case 'coach':
        return <CoachView stats={stats} transactions={data.transactions} targets={data.targets} />;
      case 'profile':
        return (
          <ProfileView
            user={user}
            auth={auth}
            badges={stats.badges}
            theme={theme}
            onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            financeData={financeData}
            onRestore={data.restoreCopy}
            onSignOut={async () => {
              await data.finishSaving();
              await auth.signOut();
            }}
            onPrivacy={() => legal.open('privacy')}
            onTerms={() => legal.open('terms')}
          />
        );
      default:
        return (
          <div className="flex flex-col gap-gutter-lg">
            <section
              aria-label="Current balance"
              className="relative overflow-hidden rounded-xl bg-electric-cobalt text-white p-5 sm:p-gutter-xl"
            >
              <Dither pattern="waves" colors={['#0a55f0', '#0950e2', '#0746cb']} dotSize={2} speed={0.4} />
              <p className="relative font-body text-body-md">Current balance</p>
              <p className="relative mt-gutter-lg font-headline text-display-lg tabular-nums break-words">
                {formatINR(stats.currentBalance)}
              </p>
            </section>
            {moneyAlerts.map((alert) => (
              <div key={alert.id} role="status" className="comic-card p-5 sm:px-gutter-xl flex items-start gap-gutter-md">
                <Icon name="warning" className="text-headline-sm text-light-primary shrink-0" />
                <div>
                  <p className="font-display text-title-md text-ink-primary">{alert.title}</p>
                  <p className="font-body text-body-md text-ink-secondary">{alert.message}</p>
                </div>
              </div>
            ))}
            <SectionCard title="No-spend streak" icon="fire">
              <Streak transactions={data.transactions} />
            </SectionCard>
            <SectionCard title="Export analytics" icon="description">
              <ExportAnalytics transactions={data.transactions} />
            </SectionCard>
          </div>
        );
    }
  };

  const firstName = firstNameOf(user.name);
  const pageMeta =
    active === 'overview'
      ? { title: greeting(firstName, user.dob), subtitle: dayNote(stats, new Date(), stats.goal.configured || data.targets.length > 0) }
      : PAGE_META[active];

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface">
      <main className="reserve-frame flex flex-col justify-between md:flex-row-reverse">
        <section className="w-full reserve-page-flow">
          <header className="mb-gutter-lg flex items-start justify-between gap-gutter-md">
            <div className="min-w-0">
              <h1 className="font-display text-headline-lg-mobile break-words">{pageMeta.title}</h1>
              <p className="font-body text-body-md text-light-on-surface-variant break-words">
                {pageMeta.subtitle}
              </p>
            </div>
            <AccountButton onClick={() => setActive('profile')} />
          </header>
          {data.saveProblem && (
            <div role="alert" className="comic-card mb-gutter-lg p-5 flex flex-wrap items-center gap-gutter-md">
              <Icon name="warning" className="text-headline-sm text-light-primary shrink-0" />
              <p className="flex-1 min-w-[200px] font-body text-body-md text-ink-primary">{data.saveProblem}</p>
              <button type="button" onClick={() => void data.retrySave()} className="comic-btn press px-gutter-lg py-gutter-md text-label-md">
                Try again
              </button>
            </div>
          )}
          {renderView()}
        </section>

        {/* A bar along the bottom on phones, a rail on tablets and a sidebar on desktops.
            The keyboard leaves little room on a phone, so the form gets all of it. */}
        <footer className={`reserve-nav w-full ${keyboardOpen ? 'max-md:hidden' : ''}`}>
          <nav aria-label="Primary navigation" className="w-full h-full rounded-xl border border-light-outline bg-light-surface p-gutter-xs md:rounded-none md:border-0 md:p-0">
            <ul className="grid grid-cols-5 items-center justify-items-center md:flex md:flex-col md:items-stretch md:gap-gutter-xs md:h-full">
              <NavButton keyName="overview" label="Overview" active={active === 'overview'} onClick={() => setActive('overview')} icon="overview" />
              <NavButton keyName="transactions" label="Transactions" active={active === 'transactions'} onClick={() => setActive('transactions')} icon="receipt" wideOnly />
              <NavButton keyName="goals" label="Budget" active={active === 'goals'} onClick={() => setActive('goals')} icon="budget" />
              <li className="md:order-first md:mb-gutter-sm">
                <button type="button" data-tour="add" onClick={() => setActive('transactions')} className="reserve-nav-item comic-btn comic-cta press w-12 h-11">
                  <Icon name="add" className="text-title-md" />
                  <span className="reserve-nav-label">Add entry</span>
                </button>
              </li>
              <NavButton keyName="calendar" label="Calendar" active={active === 'calendar'} onClick={() => setActive('calendar')} icon="calendar" />
              <NavButton keyName="coach" label="Money Coach" active={active === 'coach'} onClick={() => setActive('coach')} icon="bulb" />
              <NavButton keyName="profile" label="Profile" active={active === 'profile'} onClick={() => setActive('profile')} icon="person" wideOnly className="md:mt-auto" />
            </ul>
          </nav>
        </footer>
      </main>

      {user.authProvider === 'google' && data.pendingImport && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-primary/60 p-gutter-md">
          <section role="dialog" aria-modal="true" aria-labelledby="sync-conflict-title" className="comic-card w-full max-w-lg p-gutter-xl">
            <h2 id="sync-conflict-title" className="font-display text-headline-sm text-ink-primary">Choose which data to keep</h2>
            <p className="mt-gutter-sm font-body text-body-md text-ink-secondary">
              Your Google account already has entries, and this device has {data.pendingImport.transactions.length} more. Combine them, or keep only what is in your Google account?
            </p>
            <div className="mt-gutter-xl flex flex-wrap justify-end gap-gutter-sm">
              <button type="button" onClick={() => data.resolveSyncConflict('cloud')} className="comic-btn press px-gutter-lg py-gutter-md text-label-md">Keep Google data</button>
              <button type="button" onClick={() => data.resolveSyncConflict('merge')} className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-md">Combine both</button>
            </div>
          </section>
        </div>
      )}

      {earned.length > 0 && <BadgeEarned badges={earned} firstName={firstName} onClose={closeEarned} />}
      {/* Asked after the first expense: before it, this would cover the button that adds one. */}
      {!isNew && stats.totalOut > 0 && <NotificationPrompt permission={permission} onAllow={request} />}
      {onWelcomed && !data.pendingImport && !tour && (
        <Welcome
          user={user}
          stats={stats}
          budget={data.budget}
          targets={data.targets}
          onAddMoney={data.addOpeningMoney}
          onSaveBudget={data.setBudget}
          onAddTarget={data.addTarget}
          onDone={onWelcomed}
          onTour={() => setTour({ beganEmpty: isEmpty })}
        />
      )}
      {onWelcomed && !data.pendingImport && tour && (
        <DemoTour
          onKeep={onWelcomed}
          onReset={tour.beganEmpty ? () => { data.reset(); onWelcomed(); } : undefined}
          onNavigate={(k) => setActive(k as NavKey)}
          onLoadSample={isEmpty ? data.loadSample : undefined}
        />
      )}
    </div>
  );
}

function AccountButton({ onClick }: { onClick: () => void }): JSX.Element {
  return (
    <button type="button" data-tour="profile" aria-label="Account" onClick={onClick} className="comic-btn press w-11 h-11 shrink-0 md:hidden">
      <Icon name="person" className="text-title-md" />
    </button>
  );
}

function NavButton({
  keyName,
  label,
  active,
  onClick,
  icon,
  wideOnly = false,
  className = '',
}: {
  keyName: NavKey;
  label: string;
  active: boolean;
  onClick: () => void;
  icon: 'overview' | 'budget' | 'calendar' | 'bulb' | 'receipt' | 'person';
  /** Phones reach this screen another way, so their bar leaves it out. */
  wideOnly?: boolean;
  className?: string;
}): JSX.Element {
  return (
    <li className={`${wideOnly ? 'max-md:hidden' : ''} ${className}`}>
      <button
        type="button"
        data-tour={keyName}
        aria-current={active ? 'page' : undefined}
        onClick={onClick}
        className={`reserve-nav-item press flex items-center justify-center w-12 h-11 rounded-md ${
          active
            ? 'bg-light-surface-variant text-light-primary'
            : 'text-light-on-surface-variant hover:text-light-primary'
        }`}
      >
        {icon === 'overview' ? (
          <span className="reserve-nav-logo" aria-hidden="true" />
        ) : (
          <Icon name={icon} className="text-title-md" />
        )}
        <span className="reserve-nav-label">{label}</span>
      </button>
    </li>
  );
}
