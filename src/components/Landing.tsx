import { useEffect, useState } from 'react';
import type { UseAuth } from '../hooks/useAuth';
import { isNative } from '../utils/native';
import { HomePage } from './HomePage';
import { AuthPage } from './AuthPage';
import { LegalPage } from './LegalPage';
import { IphonePage } from './IphonePage';

/** Public shell shown when no profile is active: the home page, with the
 *  sign-in form and the legal pages reached from its buttons. The Android app opens at the form,
 *  because the home page is for people who do not have the app yet. */
export function Landing({ auth }: { auth: UseAuth }): JSX.Element {
  const [view, setView] = useState<'home' | 'auth' | 'iphone'>(isNative ? 'auth' : 'home');
  const [legal, setLegal] = useState<'privacy' | 'terms' | null>(null);
  const [mode, setMode] = useState<'in' | 'up'>('in');

  useEffect(() => {
    if (view === 'iphone') window.scrollTo(0, 0);
  }, [view]);

  const legalPage = legal && <LegalPage page={legal} onBack={() => setLegal(null)} onNavigate={setLegal} />;

  if (view === 'auth') {
    return (
      <>
        {legalPage}
        {/* Only hidden, so reading a legal page does not empty the form. */}
        <div hidden={legal !== null}>
          <AuthPage auth={auth} initialMode={mode} onCancel={isNative ? undefined : () => setView('home')} onLegal={setLegal} />
        </div>
      </>
    );
  }
  if (legalPage) return legalPage;
  if (view === 'iphone') return <IphonePage onBack={() => setView('home')} />;
  return (
    <HomePage
      onStart={(next) => {
        setMode(next);
        setView('auth');
      }}
      onLegal={setLegal}
      onIphone={() => setView('iphone')}
    />
  );
}
