import { useEffect, useMemo, useState } from 'react';
import type { UserAccount } from '../types';
import type { UseAuth } from '../hooks/useAuth';
import { useFinanceData } from '../hooks/useFinanceData';
import { useFinanceStats } from '../hooks/useFinanceStats';
import { LegalPage } from './LegalPage';
import { currencyForCountry } from '../utils/currency';
import { setActiveCurrency } from '../utils/format';
import { Icon } from './ui/Icon';
import { OverviewView } from './views/OverviewView';
import { TransactionsView } from './views/TransactionsView';
import { CalendarView } from './views/CalendarView';
import { GoalsView } from './views/GoalsView';
import { CoachView } from './views/CoachView';
import { ProfileView } from './views/ProfileView';
import { NotificationPrompt } from './NotificationPrompt';
import { DemoTour } from './DemoTour';
import { useSystemNotifications } from '../hooks/useSystemNotifications';

type NavKey = 'overview' | 'transactions' | 'calendar' | 'goals' | 'coach' | 'profile';
type Theme = 'light' | 'dark';

interface NavItem {
  key: NavKey;
  label: string;
  icon: string;
}

const NAV: NavItem[] = [
  { key: 'overview', label: 'Overview', icon: 'space_dashboard' },
  { key: 'transactions', label: 'Transactions', icon: 'receipt_long' },
  { key: 'calendar', label: 'Calendar', icon: 'calendar_month' },
  { key: 'goals', label: 'Budgets', icon: 'savings' },
  { key: 'coach', label: 'Money Coach', icon: 'psychology' },
];

const PAGE_META: Record<NavKey, { title: string; subtitle: string }> = {
  overview: { title: 'Overview', subtitle: 'Your money at a glance' },
  transactions: { title: 'Transactions', subtitle: 'Log, edit and search your entries' },
  calendar: { title: 'Calendar', subtitle: 'Review past days and plan future promises' },
  goals: { title: 'Budgets', subtitle: 'Spending limits and daily savings plans' },
  coach: { title: 'Money Coach', subtitle: 'Advice from your spending' },
  profile: { title: 'Profile', subtitle: 'Your account details' },
};

interface AppShellProps {
  user: UserAccount;
  auth: UseAuth;
  /** When set, a first-run interactive tour overlays the real app. */
  tour?: { onDone: () => void };
}

function profileSubtitle(user: UserAccount): string {
  if (user.isDemo) return 'Demo account';
  return user.email ? 'Signed in' : 'Local profile';
}

/** Lowercase comic wordmark: ink badge + Biski type. */
function Wordmark({ size = 'md' }: { size?: 'md' | 'sm' }): JSX.Element {
  const badge = size === 'md' ? 'w-9 h-9 text-title-md' : 'w-8 h-8 text-body-md';
  const text = size === 'md' ? 'text-headline-sm' : 'text-headline-sm';
  return (
    <span className="flex items-center gap-gutter-sm">
      <span className={`comic-badge ${badge} bg-ink-primary text-mint-cream font-display shrink-0`}>
        P
      </span>
      <span className={`font-display ${text} lowercase tracking-[-0.03em] text-ink-primary`}>
        Pocmon
      </span>
    </span>
  );
}

export function AppShell({ user, auth, tour }: AppShellProps): JSX.Element {
  // Money is shown in the user's currency, derived from their country. Set it
  // before any child formats a value so the first paint uses the right symbol.
  setActiveCurrency(currencyForCountry(user.country));

  const data = useFinanceData(user);
  const stats = useFinanceStats(data.transactions, data.goal, data.budget, data.promises);
  const [active, setActive] = useState<NavKey>('overview');
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem('pocmon.theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [legalPage, setLegalPage] = useState<'privacy' | 'terms' | null>(null);
  const meta = PAGE_META[active];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('pocmon.theme', theme);
    } catch {
      // The theme still applies for this session when storage is unavailable.
    }
  }, [theme]);

  // State-derived events (a broken promise, a new no-spend streak) auto-fire to
  // the device's notification centre; a first-run prompt asks for permission.
  const notifyAlerts = useMemo(
    () => stats.alerts.filter((a) => a.id === 'promise-broken' || a.id === 'streak'),
    [stats.alerts],
  );
  const { permission, request } = useSystemNotifications(notifyAlerts);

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
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-ink-secondary">
        <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">loading your money…</span>
      </div>
    );
  }

  if (legalPage) {
    return (
      <LegalPage
        page={legalPage}
        onBack={() => setLegalPage(null)}
        onNavigate={setLegalPage}
      />
    );
  }

  const renderView = (): JSX.Element => {
    switch (active) {
      case 'overview':
        return (
          <OverviewView
            stats={stats}
            transactions={data.transactions}
            goal={data.goal}
            onSaveGoal={data.setGoal}
          />
        );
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
            noSpendStreak={stats.noSpendStreak}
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
            transactions={data.transactions}
            onAddTarget={data.addTarget}
            onUpdateTarget={data.updateTarget}
            onRemoveTarget={data.removeTarget}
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
            financeData={{
              transactions: data.transactions,
              goal: data.goal,
              budget: data.budget,
              promises: data.promises,
              targets: data.targets,
            }}
            onPrivacy={() => setLegalPage('privacy')}
          />
        );
      default:
        return (
          <OverviewView
            stats={stats}
            transactions={data.transactions}
            goal={data.goal}
            onSaveGoal={data.setGoal}
          />
        );
    }
  };

  // Mobile dock: split the tabs around the raised quick-add button.
  const leftTabs = NAV.slice(0, 3);
  const rightTabs = NAV.slice(3);

  return (
    <div className="app-shell min-h-screen flex bg-light-surface text-ink-primary">
      {/* Desktop sidebar — white comic panel */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen sticky top-0 h-screen p-gutter-xl">
        <div className="comic-card w-full h-full p-gutter-lg flex flex-col justify-between">
          <div className="flex flex-col gap-gutter-xl">
            <button
              type="button"
              onClick={() => setActive('overview')}
              aria-label="Pocmon home — go to Overview"
              className="press text-left self-start"
            >
              <Wordmark />
            </button>

            <nav aria-label="Primary" className="flex flex-col gap-gutter-sm">
              {NAV.map((item) => {
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    data-tour={item.key}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActive(item.key)}
                    className={`flex items-center gap-gutter-md px-gutter-lg py-gutter-md rounded-full text-left font-label text-label-lg press ${
                      isActive
                        ? 'bg-mint-sage text-ink-primary border-2 border-ink-primary shadow-comic-sm'
                        : 'bg-transparent text-ink-secondary border-2 border-transparent shadow-none hover:bg-mint-cream'
                    }`}
                  >
                    <Icon name={item.icon} className="text-headline-sm" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t-2 border-ink-primary">
            <button
              type="button"
              data-tour="profile"
              onClick={() => setActive('profile')}
              aria-current={active === 'profile' ? 'page' : undefined}
              aria-label="Profile"
              className="press flex items-center gap-gutter-sm text-left rounded-full px-gutter-sm py-gutter-xs hover:bg-mint-cream"
            >
              <span className="comic-badge w-10 h-10 rounded-full bg-mint-sage text-ink-primary shrink-0 font-display text-title-md">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg truncate text-ink-primary">{user.name}</span>
                <span className="font-label text-label-sm text-ink-secondary">{profileSubtitle(user)}</span>
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col max-w-[1280px] w-full mx-auto">
        {/* Mobile compact top bar */}
        <div className="lg:hidden sticky top-0 z-20 h-14 flex items-center justify-between px-page-margin-mobile bg-mint-cream border-b-2 border-ink-primary">
          <button type="button" onClick={() => setActive('overview')} aria-label="Pocmon home">
            <Wordmark size="sm" />
          </button>
          <div className="flex items-center gap-gutter-sm">
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
            <button
              type="button"
              data-tour="profile"
              onClick={() => setActive('profile')}
              aria-label="Profile"
              className="press comic-badge rounded-full w-9 h-9 bg-mint-sage text-ink-primary shadow-comic-sm"
            >
              <Icon name="account_circle" className="text-title-md" />
            </button>
          </div>
        </div>

        <div className="px-page-margin-mobile lg:px-page-margin-web py-gutter-lg lg:py-gutter-2xl pb-28 lg:pb-gutter-2xl flex flex-col gap-gutter-xl">
          <header className="flex flex-wrap items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink-primary">
                {meta.title}
              </h1>
              <p className="font-body text-body-md text-ink-secondary">{meta.subtitle}</p>
            </div>

            {/* Top-right actions — desktop (mobile has them in the top bar) */}
            <div className="hidden lg:flex items-center gap-gutter-md">
              <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
              <button
                type="button"
                data-tour="add"
                onClick={() => setActive('transactions')}
                className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-lg"
              >
                <Icon name="add" className="text-headline-sm" />
                Log Expense
              </button>
            </div>
          </header>

          {user.authProvider === 'google' && (
            <section
              aria-live="polite"
              className="comic-card flex flex-wrap items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md"
            >
              <p className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-ink-secondary">
                <Icon
                  name={data.syncStatus === 'synced' ? 'cloud_done' : data.syncStatus === 'error' ? 'cloud_off' : 'cloud_sync'}
                  className="text-title-md"
                />
                {data.syncStatus === 'loading' && 'Loading your cloud data…'}
                {data.syncStatus === 'syncing' && 'Syncing your changes…'}
                {data.syncStatus === 'synced' && 'Your finance data is synced to Google.'}
                {data.syncStatus === 'error' && (data.syncError ?? 'Cloud sync needs attention.')}
                {data.syncStatus === 'conflict' && 'Choose how to handle your existing cloud and local data.'}
              </p>
              {data.syncStatus === 'error' && (
                <button
                  type="button"
                  onClick={data.retrySync}
                  className="comic-btn press bg-surface-paper px-gutter-md py-gutter-sm text-label-md"
                >
                  Retry sync
                </button>
              )}
            </section>
          )}

          <main>{renderView()}</main>
        </div>
      </div>

      {user.authProvider === 'google' && data.pendingImport && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-primary/60 p-gutter-md">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sync-conflict-title"
            className="comic-card w-full max-w-lg p-gutter-xl"
          >
            <h2 id="sync-conflict-title" className="font-display text-headline-sm text-ink-primary">
              Choose which data to keep
            </h2>
            <p className="mt-gutter-sm font-body text-body-md text-ink-secondary">
              This Google account already has finance data, and this device has{' '}
              {data.pendingImport.transactions.length} local transactions. Merge both sets, or use only
              the cloud data? Matching item IDs keep the cloud version.
            </p>
            {data.syncError && (
              <p role="alert" className="mt-gutter-md font-body text-body-sm text-ink-primary">
                {data.syncError}
              </p>
            )}
            <div className="mt-gutter-xl flex flex-wrap justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => void data.resolveSyncConflict('cloud')}
                disabled={data.syncStatus === 'syncing'}
                className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-md text-label-md"
              >
                Keep cloud data
              </button>
              <button
                type="button"
                onClick={() => void data.resolveSyncConflict('merge')}
                disabled={data.syncStatus === 'syncing'}
                className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-md"
              >
                Merge local data
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Mobile floating comic dock — 3 tabs · raised + · 3 tabs */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-4 left-4 right-4 z-30 h-16 rounded-full bg-surface-paper border-2 border-ink-primary shadow-comic flex items-center justify-between px-gutter-sm"
      >
        <div className="flex items-center gap-gutter-xs flex-1 justify-around">
          {leftTabs.map((item) => (
            <DockTab key={item.key} item={item} active={active} onSelect={setActive} />
          ))}
        </div>

        <button
          type="button"
          data-tour="add"
          onClick={() => setActive('transactions')}
          aria-label="Quick add expense"
          className="press comic-badge rounded-full w-12 h-12 -mt-8 bg-light-primary text-light-on-primary shadow-comic shrink-0 mx-gutter-xs"
        >
          <Icon name="add" className="text-headline-md" />
        </button>

        <div className="flex items-center gap-gutter-xs flex-1 justify-around">
          {rightTabs.map((item) => (
            <DockTab key={item.key} item={item} active={active} onSelect={setActive} />
          ))}
        </div>
      </nav>

      {!tour && <NotificationPrompt permission={permission} onAllow={request} />}
      {tour && (
        <DemoTour
          onKeep={tour.onDone}
          onReset={async () => {
            await data.reset();
            tour.onDone();
          }}
          onNavigate={(k) => setActive(k as NavKey)}
          onLoadSample={data.loadSample}
        />
      )}
    </div>
  );
}

function DockTab({
  item,
  active,
  onSelect,
}: {
  item: NavItem;
  active: NavKey;
  onSelect: (key: NavKey) => void;
}): JSX.Element {
  const isActive = active === item.key;
  return (
    <button
      type="button"
      data-tour={item.key}
      aria-current={isActive ? 'page' : undefined}
      aria-label={item.label}
      onClick={() => onSelect(item.key)}
      className={`inline-flex items-center justify-center flex-1 min-w-0 h-11 rounded-full press ${
        isActive
          ? 'bg-mint-sage text-ink-primary border-2 border-ink-primary'
          : 'text-ink-secondary'
      }`}
    >
      <Icon name={item.icon} className="text-headline-sm" />
    </button>
  );
}

function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}): JSX.Element {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      className="press inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline bg-light-surface text-light-primary"
    >
      <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} className="text-title-md" />
    </button>
  );
}
