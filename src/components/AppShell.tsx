import { useEffect, useMemo, useState } from 'react';
import type { UserAccount } from '../types';
import type { UseAuth } from '../hooks/useAuth';
import { useFinanceData } from '../hooks/useFinanceData';
import { useFinanceStats } from '../hooks/useFinanceStats';
import { LegalPage } from './LegalPage';
import { currencyForCountry } from '../utils/currency';
import { setActiveCurrency, formatINR } from '../utils/format';
import { OverviewView } from './views/OverviewView';
import { TransactionsView } from './views/TransactionsView';
import { CalendarView } from './views/CalendarView';
import { GoalsView } from './views/GoalsView';
import { CoachView } from './views/CoachView';
import { ProfileView } from './views/ProfileView';
import { LoadingScreen } from './LoadingScreen';
import { NotificationPrompt } from './NotificationPrompt';
import { DemoTour } from './DemoTour';
import { useSystemNotifications } from '../hooks/useSystemNotifications';

type NavKey = 'overview' | 'transactions' | 'calendar' | 'goals' | 'coach' | 'profile';
type Theme = 'light' | 'dark';

const PAGE_META: Record<Exclude<NavKey, 'overview'>, { title: string; subtitle: string }> = {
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
    return <LoadingScreen theme={theme} />;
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
            theme={theme}
            onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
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

  const isDark = theme === 'dark';
  const greeting = `HELLO ${user.name.trim().split(/\s+/)[0]?.toUpperCase() || 'VISHAL'}`;
  const year = new Date().getFullYear();
  const balance = formatINR(stats.currentBalance);
  const pageMeta = active === 'overview' ? null : PAGE_META[active];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-dark-surface' : 'bg-light-surface'} reserve-frame-shell`}>
      <main
        className={`reserve-frame flex flex-col justify-between ${
          isDark ? 'reserve-dark-frame' : 'reserve-light-frame'
        }`}
      >
        {isDark ? (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="inspo-corner-glow absolute -top-12 -right-12 w-72 h-72 rounded-full" />
              <div className="inspo-halo-orb absolute left-1/2 -translate-x-1/2 top-28 w-80 h-80 rounded-full" />
            </div>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05] mix-blend-screen z-20">
              <filter id="reserve-inspo-grain">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
                <feColorMatrix type="saturate" values="0" />
              </filter>
              <rect width="100%" height="100%" filter="url(#reserve-inspo-grain)" />
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-5 w-px bg-grid-hairline z-0" />
          </>
        ) : (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="aura-orb-primary absolute left-1/2 -translate-x-1/2 top-24 w-80 h-80 rounded-full" />
              <div className="aura-orb-tangent absolute left-1/2 -translate-x-1/2 bottom-16 w-40 h-40 rounded-full opacity-80" />
            </div>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.055] mix-blend-multiply z-20">
              <filter id="reserve-film-grain">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
                <feColorMatrix type="saturate" values="0" />
              </filter>
              <rect width="100%" height="100%" filter="url(#reserve-film-grain)" />
            </svg>
            <aside aria-label="Account metadata" className="pointer-events-none absolute right-gutter-md top-1/2 -translate-y-1/2 z-10">
              <span className="vertical-marginalia font-mono text-mono-sm uppercase text-light-on-surface-variant opacity-80 tabular-nums">
                DEC {year} | AUTO-SAVE
              </span>
            </aside>
          </>
        )}

        {active === 'overview' ? (
          <header className={isDark ? 'relative z-10 flex flex-col gap-3 w-full pl-3' : 'relative z-10 flex flex-col items-start gap-gutter-xs pt-gutter-sm w-full'}>
            {isDark ? (
            <>
              <div className="w-full flex items-center justify-between gap-3 min-h-[44px] border-b border-grid-hairline pb-3">
                <p className="font-mono text-mono-sm font-bold uppercase text-dark-primary">{greeting}</p>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-mono-sm font-medium text-dark-on-surface-variant tabular-nums">[ {year} ]</span>
                  <button type="button" aria-label="Account" onClick={() => setActive('profile')} className="tap-target inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-dark-outline bg-dark-surface-variant/75 backdrop-blur-md text-dark-on-surface hover:border-dark-primary hover:text-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary">
                    <ReserveAccountIcon />
                  </button>
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <h1 className="font-display text-display-lg-mobile text-dark-on-surface tracking-tight">Reserve</h1>
                <p className="font-title text-title-md text-dark-on-surface-variant">Quietly compounding</p>
              </div>
            </>
          ) : (
            <>
              <div className="w-full flex items-center justify-between">
                <p className="font-mono text-mono-sm font-bold uppercase text-light-on-surface">{greeting}</p>
                <button type="button" aria-label="Account" onClick={() => setActive('profile')} className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-light-outline bg-light-surface/65 backdrop-blur-md text-light-primary transition-colors duration-state-change ease-state-change hover:bg-light-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
                  <ReserveAccountIcon small />
                </button>
              </div>
              <h1 className="font-display text-display-lg-mobile text-light-on-surface tracking-tight">Reserve</h1>
              <p className="font-title text-title-md text-light-on-surface-variant">Quietly compounding</p>
            </>
            )}
          </header>
        ) : null}

        <section
          aria-label={active === 'overview' ? 'Savings balance' : undefined}
          className={active === 'overview'
            ? isDark
              ? 'relative z-10 w-full pl-3 reserve-main-scroll'
              : 'relative z-10 flex flex-col items-center text-center reserve-main-scroll'
            : `relative z-10 w-full reserve-page-flow ${isDark ? 'pl-3' : ''}`}
        >
          {active === 'overview' ? (
            isDark ? (
              <div className="w-full rounded-xl border border-dark-outline bg-dark-surface-variant/80 backdrop-blur-md px-5 py-7 flex flex-col items-center text-center gap-3">
                <div className="w-full flex items-center justify-between border-b border-grid-hairline pb-2.5">
                  <span className="font-mono text-mono-sm font-medium uppercase text-dark-on-surface-variant tabular-nums">
                    DEC {year}
                  </span>
                  <span className="font-mono text-mono-sm font-medium uppercase text-dark-on-surface-variant tabular-nums">AUTO-SAVE</span>
                </div>
                <p className="reserve-dark-headline font-headline font-bold text-dark-on-surface tabular-nums pt-1">{balance}</p>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-dark-outline bg-dark-surface/70 px-3 py-1 text-dark-on-surface-variant">
                  <svg className="w-3.5 h-3.5 shrink-0 text-dark-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M7 17L17 7" /><path d="M8 7h9v9" />
                  </svg>
                  <span className="font-mono text-mono-sm font-medium tabular-nums">+4.2% monthly pace</span>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-xl border border-light-outline bg-light-surface/60 backdrop-blur-md px-gutter-lg py-gutter-lg flex flex-col items-center gap-gutter-xs">
                <p className="font-headline text-headline-lg-mobile text-light-on-surface tabular-nums">{balance}</p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">+4.2% monthly pace</p>
              </div>
            )
          ) : (
            <div className={`w-full ${isDark ? 'reserve-dark-content' : 'reserve-light-content'}`}>
              <header className="mb-gutter-xl flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <h1 className={`font-display text-headline-lg-mobile ${isDark ? 'text-dark-on-surface' : 'text-light-on-surface'}`}>
                    {pageMeta?.title}
                  </h1>
                  <p className={`font-body text-body-md ${isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'}`}>
                    {pageMeta?.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Account"
                  onClick={() => setActive('profile')}
                  className={`tap-target inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 ${
                    isDark
                      ? 'border-dark-outline bg-dark-surface-variant/75 text-dark-on-surface focus-visible:ring-dark-primary'
                      : 'border-light-outline bg-light-surface/65 text-light-primary focus-visible:ring-light-primary'
                  }`}
                >
                  <ReserveAccountIcon />
                </button>
              </header>
              {renderView()}
            </div>
          )}
        </section>

        <footer className={`${isDark ? 'relative z-10 flex flex-col items-center gap-3 w-full pl-3' : 'relative z-10 flex flex-col items-center gap-gutter-md pb-gutter-xs w-full'}`}>
          <nav aria-label="Primary navigation" className={isDark ? 'w-full rounded-full border border-dark-outline bg-dark-surface-variant/80 backdrop-blur-lg px-2 py-1.5' : 'w-full rounded-full border border-light-outline bg-light-surface/65 backdrop-blur-lg px-gutter-sm py-gutter-xs'}>
            <ul className={isDark ? 'grid grid-cols-5 items-center justify-items-center gap-2' : 'grid grid-cols-5 items-center justify-items-center'}>
              <ReserveNavButton dark={isDark} keyName="overview" label="Overview" active={active === 'overview'} onClick={() => setActive('overview')} icon="overview" />
              <ReserveNavButton dark={isDark} keyName="goals" label="Budget" active={active === 'goals'} onClick={() => setActive('goals')} icon="budget" />
              <li>
                <button type="button" aria-label="Quick add" onClick={() => setActive('transactions')} className={isDark ? 'tap-target min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-full bg-dark-primary text-dark-on-primary hover:bg-cobalt-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary focus-visible:ring-offset-2' : 'w-10 h-10 flex items-center justify-center rounded-full bg-light-primary text-light-on-primary transition-colors duration-state-change ease-state-change hover:bg-cobalt-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2'}>
                  <ReservePlusIcon dark={isDark} />
                </button>
              </li>
              <ReserveNavButton dark={isDark} keyName="calendar" label="Calendar" active={active === 'calendar'} onClick={() => setActive('calendar')} icon="calendar" />
              <ReserveNavButton dark={isDark} keyName="coach" label="Money Coach" active={active === 'coach'} onClick={() => setActive('coach')} icon="coach" />
            </ul>
          </nav>
        </footer>
      </main>

      {user.authProvider === 'google' && data.pendingImport && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-primary/60 p-gutter-md">
          <section role="dialog" aria-modal="true" aria-labelledby="sync-conflict-title" className="comic-card w-full max-w-lg p-gutter-xl">
            <h2 id="sync-conflict-title" className="font-display text-headline-sm text-ink-primary">Choose which data to keep</h2>
            <p className="mt-gutter-sm font-body text-body-md text-ink-secondary">
              This Google account already has finance data, and this device has {data.pendingImport.transactions.length} local transactions. Merge both sets, or use only the cloud data?
            </p>
            <div className="mt-gutter-xl flex flex-wrap justify-end gap-gutter-sm">
              <button type="button" onClick={() => void data.resolveSyncConflict('cloud')} disabled={data.syncStatus === 'syncing'} className="comic-btn press px-gutter-lg py-gutter-md text-label-md">Keep cloud data</button>
              <button type="button" onClick={() => void data.resolveSyncConflict('merge')} disabled={data.syncStatus === 'syncing'} className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-md">Merge local data</button>
            </div>
          </section>
        </div>
      )}

      {!tour && <NotificationPrompt permission={permission} onAllow={request} />}
      {tour && (
        <DemoTour
          onKeep={tour.onDone}
          onReset={async () => { await data.reset(); tour.onDone(); }}
          onNavigate={(k) => setActive(k as NavKey)}
          onLoadSample={data.loadSample}
        />
      )}
    </div>
  );
}

function ReserveAccountIcon({ small = false }: { small?: boolean }): JSX.Element {
  return (
    <svg className={small ? 'w-4 h-4' : 'w-5 h-5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5.5 19.5c1.5-3.2 4-4.5 6.5-4.5s5 1.3 6.5 4.5" />
    </svg>
  );
}

function ReservePlusIcon({ dark }: { dark: boolean }): JSX.Element {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dark ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14" /><path d="M5 12h14" />
    </svg>
  );
}

function ReserveNavIcon({ icon, dark }: { icon: 'overview' | 'budget' | 'calendar' | 'coach'; dark: boolean }): JSX.Element {
  if (icon === 'overview') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dark ? 1.9 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 16V8h4.2a2.6 2.6 0 0 1 0 5.2H9" /><path d="M12.5 13.2 15.5 16" />
      </svg>
    );
  }
  if (icon === 'budget') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dark ? 1.8 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="16" height="14" rx="2.5" /><path d="M8 15v-3" /><path d="M12 15V9" /><path d="M16 15v-5" />
      </svg>
    );
  }
  if (icon === 'calendar') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dark ? 1.8 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M8.5 3.5v3" /><path d="M15.5 3.5v3" /><path d="M4 10h16" /><circle cx="12" cy="14.75" r="1.35" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5c1.3 4.2 4.3 7.2 8.5 8.5-4.2 1.3-7.2 4.3-8.5 8.5-1.3-4.2-4.3-7.2-8.5-8.5 4.2-1.3 7.2-4.3 8.5-8.5Z" />
    </svg>
  );
}

function ReserveNavButton({
  dark,
  keyName,
  label,
  active,
  onClick,
  icon,
}: {
  dark: boolean;
  keyName: NavKey;
  label: string;
  active: boolean;
  onClick: () => void;
  icon: 'overview' | 'budget' | 'calendar' | 'coach';
}): JSX.Element {
  const className = dark
    ? `tap-target nav-pill-btn min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-full ${active ? 'bg-dark-outline/80 text-dark-on-surface' : 'text-dark-on-surface-variant hover:text-dark-on-surface'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary`
    : `nav-pill-btn w-10 h-10 flex items-center justify-center rounded-full ${active ? 'bg-light-surface-variant/85 text-light-primary' : 'text-light-on-surface-variant hover:text-light-primary'} transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary`;
  return (
    <li>
      <button type="button" data-nav-item={keyName} aria-label={label} aria-current={active ? 'page' : undefined} onClick={onClick} className={className}>
        <ReserveNavIcon icon={icon} dark={dark} />
      </button>
    </li>
  );
}
