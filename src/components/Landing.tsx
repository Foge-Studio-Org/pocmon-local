import { useState } from 'react';
import type { UseAuth } from '../hooks/useAuth';
import { HomePage } from './HomePage';
import { AuthPage } from './AuthPage';
import { LegalPage } from './LegalPage';


/** Public shell shown when no profile is active: the home page, with the
 *  sign-in form and the legal pages reached from its buttons. */
export function Landing({ auth }: { auth: UseAuth }): JSX.Element {
  const [view, setView] = useState<'home' | 'auth'>('home');
  const [legal, setLegal] = useState<'privacy' | 'terms' | null>(null);
  const [mode, setMode] = useState<'in' | 'up'>('in');

  const legalPage = legal && <LegalPage page={legal} onBack={() => setLegal(null)} onNavigate={setLegal} />;

  if (view === 'auth') {
    return (
      <>
        {legalPage}
        {/* Only hidden, so reading a legal page does not empty the form. */}
        <div hidden={legal !== null}>
          <AuthPage auth={auth} initialMode={mode} onCancel={() => setView('home')} onLegal={setLegal} />
        </div>
      </>
    );
  }
  if (legalPage) return legalPage;
  return (
    <HomePage
      onStart={(next) => {
        setMode(next);
        setView('auth');
      }}
      onLegal={setLegal}
    />
  );
}
