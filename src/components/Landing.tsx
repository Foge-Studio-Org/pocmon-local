import { useState } from 'react';
import type { UseAuth } from '../hooks/useAuth';
import { HomePage } from './HomePage';
import { AuthPage } from './AuthPage';
import { LegalPage } from './LegalPage';

type View = 'home' | 'auth' | 'privacy' | 'terms';

/** Public shell shown when no profile is active: the home page, with the
 *  sign-in form and the legal pages reached from its buttons. */
export function Landing({ auth }: { auth: UseAuth }): JSX.Element {
  const [view, setView] = useState<View>('home');
  const [mode, setMode] = useState<'in' | 'up'>('in');

  if (view === 'auth') {
    return <AuthPage auth={auth} initialMode={mode} onCancel={() => setView('home')} />;
  }
  if (view === 'privacy' || view === 'terms') {
    return <LegalPage page={view} onBack={() => setView('home')} onNavigate={setView} />;
  }
  return (
    <HomePage
      onStart={(next) => {
        setMode(next);
        setView('auth');
      }}
      onLegal={setView}
    />
  );
}
