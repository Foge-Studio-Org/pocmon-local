import { useState } from 'react';
import type { FormEvent } from 'react';
import type { UseAuth, AuthResult } from '../hooks/useAuth';
import { COUNTRY_NAMES, currencyForCountry } from '../utils/currency';
import { currencySymbol, todayISO } from '../utils/format';
import { Icon } from './ui/Icon';

interface AuthPageProps {
  auth: UseAuth;
  /** Called after a profile is selected. */
  onDone?: () => void;
  /** When provided, shows a Back control to return to the home page. */
  onCancel?: () => void;
  /** Which tab the form opens on. */
  initialMode?: Mode;
}

type Mode = 'in' | 'up';

export function AuthPage({ auth, onDone, onCancel, initialMode = 'in' }: AuthPageProps): JSX.Element {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = async (promise: Promise<AuthResult>): Promise<void> => {
    setBusy(true);
    try {
      const result = await promise;
      if (result.ok) {
        onDone?.();
      } else if (result.notice) {
        setNotice(result.notice);
      } else {
        setError(result.error ?? 'Something went wrong.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === 'up') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!country) {
        setError('Please choose your country.');
        return;
      }
      if (!dob) {
        setError('Please enter your date of birth.');
        return;
      }
      void finish(auth.signUp({ name, email, password, country, dob, phone }));
    } else {
      void finish(auth.signIn({ email, password }));
    }
  };

  const handleGoogleSignIn = (): void => {
    setError(null);
    setNotice(null);
    void finish(auth.signInWithGoogle());
  };

  const switchMode = (next: Mode): void => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="min-h-screen bg-mint-cream text-ink-primary flex items-center justify-center px-page-margin-mobile lg:px-page-margin-web py-section">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="comic-btn press self-start bg-surface-paper px-gutter-lg py-gutter-sm text-label-md"
          >
            <Icon name="arrow_back" className="text-title-md" />
            Back to home
          </button>
        )}

        <div className="flex items-center gap-gutter-sm">
          <span className="comic-badge w-9 h-9 bg-mint-sage text-ink-primary font-display text-title-md shadow-comic-sm">
            P
          </span>
          <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">Pocmon</span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-display text-headline-md text-ink-primary">
              {mode === 'in' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="font-body text-body-md text-ink-secondary">
              {mode === 'in'
                ? 'Sign in to pick up where you left off.'
                : 'Sign up to start tracking your money.'}
            </p>
          </div>

          {/* Sign in / Sign up toggle */}
          <div className="grid grid-cols-2 gap-gutter-xs rounded-full bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-1">
            {(
              [
                { value: 'in', label: 'Sign in' },
                { value: 'up', label: 'Sign up' },
              ] as { value: Mode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={mode === tab.value}
                onClick={() => switchMode(tab.value)}
                className={`press inline-flex items-center justify-center rounded-full py-gutter-sm min-h-[44px] font-label text-label-lg ${
                  mode === tab.value
                    ? 'bg-mint-sage text-ink-primary border-2 border-ink-primary'
                    : 'text-ink-secondary border-2 border-transparent hover:bg-mint-cream'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            {mode === 'up' && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-ink-secondary">Name</span>
                <input
                  type="text"
                  value={name}
                  autoComplete="name"
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                />
              </label>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-ink-secondary">Email</span>
              <input
                type="email"
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-ink-secondary">Password</span>
              <input
                type="password"
                value={password}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'up' ? 'At least 6 characters' : 'Your password'}
                className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
              />
            </label>

            {mode === 'up' && (
              <>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-ink-secondary">Confirm password</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    autoComplete="new-password"
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-ink-secondary">Phone number</span>
                  <input
                    type="tel"
                    value={phone}
                    inputMode="tel"
                    autoComplete="tel"
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-ink-secondary">
                      Country
                      {country && (
                        <span className="text-ink-primary">
                          {' '}· {currencyForCountry(country)} ({currencySymbol(currencyForCountry(country))})
                        </span>
                      )}
                    </span>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                    >
                      <option value="" disabled>
                        Select country
                      </option>
                      {COUNTRY_NAMES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-ink-secondary">Date of birth</span>
                    <input
                      type="date"
                      value={dob}
                      max={todayISO()}
                      autoComplete="bday"
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                    />
                  </label>
                </div>
              </>
            )}

            {error && (
              <p
                role="alert"
                className="font-body text-body-sm text-mint-cream bg-ink-primary border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm"
              >
                {error}
              </p>
            )}

            {auth.authError && (
              <p role="alert" className="font-body text-body-sm text-ink-primary bg-mint-cream border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm">
                {auth.authError}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="font-body text-body-sm text-ink-primary bg-mint-sage border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm shadow-comic-sm"
              >
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name={mode === 'in' ? 'login' : 'person_add'} className="text-title-md" />
              {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm text-ink-secondary">
              <span className="h-px flex-1 bg-ink-primary/20" />
              <span className="font-label text-label-sm">or</span>
              <span className="h-px flex-1 bg-ink-primary/20" />
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy || !auth.firebaseConfigured}
              className="comic-btn press flex items-center justify-center gap-gutter-sm bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Icon name="login" className="text-title-md" />
              {mode === 'in' ? 'Continue with Google' : 'Sign up with Google'}
            </button>
            {!auth.firebaseConfigured && (
              <p className="font-body text-body-sm text-ink-secondary text-center">
                Add your Firebase project settings to enable Google sign-in.
              </p>
            )}
          </div>

          <p className="font-body text-body-sm text-ink-secondary text-center">
            Local accounts stay on this device. Google accounts can sync finance data across devices.
          </p>
        </div>
    </div>
  );
}
