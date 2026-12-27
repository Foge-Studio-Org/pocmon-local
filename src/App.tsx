import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { Landing } from './components/Landing';
import { AgeCheck, AgeRefused } from './components/AgeCheck';
import { AppShell } from './components/AppShell';
import { CookieConsent } from './components/CookieConsent';
import { LoadingScreen } from './components/LoadingScreen';

const INTRO_KEY = 'pocmon.introSeen';

/** Storage can be blocked; then the intro simply plays on every load. */
function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_KEY) !== null;
  } catch {
    return false;
  }
}

export default function App(): JSX.Element {
  const auth = useAuth();
  const [intro, setIntro] = useState(() => !introSeen());

  const endIntro = (): void => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* ignore */
    }
    setIntro(false);
  };

  // Avoid a flash before localStorage hydration completes, and let the logo
  // finish drawing once per browser session.
  if (!auth.ready || intro) {
    return <LoadingScreen onDrawn={endIntro} />;
  }

  const user = auth.currentUser;

  if (auth.ageRefused) return <AgeRefused onClose={auth.closeAgeRefused} />;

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

  if (auth.needsAge) return <AgeCheck key={user.id} auth={auth} />;

  // A new account sees the welcome over its real (empty) app until they finish it,
  // which flips the onboarded flag.
  if (!user.onboarded) {
    return (
      <>
        <AppShell
          key={`new-${user.id}`}
          user={user}
          auth={auth}
          onWelcomed={() => void auth.finishOnboarding()}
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
