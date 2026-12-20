import { useAuth } from './hooks/useAuth';
import { Landing } from './components/Landing';
import { AppShell } from './components/AppShell';
import { CookieConsent } from './components/CookieConsent';

export default function App(): JSX.Element {
  const auth = useAuth();

  // Avoid a flash before localStorage hydration completes.
  if (!auth.ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-ink-secondary">
        <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">loading Pocmon…</span>
      </div>
    );
  }

  const user = auth.currentUser;

  // The home page shows when no profile is active — on first open, or after
  // logging out. Its buttons open the sign-in form; signing in or picking a
  // profile sets the user and swaps in the app shell automatically.
  if (!user) {
    return (
      <>
        <Landing auth={auth} />
        <CookieConsent />
      </>
    );
  }

  // Brand-new accounts get an interactive tour over their real (empty) app,
  // dismissed by finishing or skipping it (which flips the onboarded flag).
  if (!user.onboarded) {
    return (
      <>
        <AppShell
          key={`tour-${user.id}`}
          user={user}
          auth={auth}
          tour={{ onDone: () => void auth.finishOnboarding() }}
        />
      </>
    );
  }

  // Remount per user so all per-user finance state resets cleanly on switch.
  return (
    <>
      <AppShell key={user.id} user={user} auth={auth} />
      <CookieConsent />
    </>
  );
}
