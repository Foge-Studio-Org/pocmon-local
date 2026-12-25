import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { UseAuth, AuthResult } from '../hooks/useAuth';
import { COUNTRY_NAMES, currencyForCountry } from '../utils/currency';
import { prepareGooglePopup } from '../utils/firebase';
import { currencySymbol } from '../utils/format';
import { HERE, isNative } from '../utils/native';
import { signUpProblem } from '../utils/validation';
import { BrandLogo } from './BrandLogo';
import { Icon } from './ui/Icon';

interface AuthPageProps {
  auth: UseAuth;
  /** Called after a profile is selected. */
  onDone?: () => void;
  /** When provided, shows a Back control to return to the home page. */
  onCancel?: () => void;
  /** Open the Privacy Policy or the Terms & Conditions. */
  onLegal: (page: 'privacy' | 'terms') => void;
  /** Which tab the form opens on. */
  initialMode?: Mode;
}

type Mode = 'in' | 'up';

export function AuthPage({ auth, onDone, onCancel, onLegal, initialMode = 'in' }: AuthPageProps): JSX.Element {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(prepareGooglePopup, []);

  const finish = async (promise: Promise<AuthResult>): Promise<void> => {
    setBusy(true);
    try {
      const result = await promise;
      if (result.ok) {
        onDone?.();
      } else if (result.notice) {
        setNotice(result.notice);
      } else {
        setError(result.error ?? 'Sign-in did not work. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const askToAgree = (): void =>
    setError('Tick the box to agree to the terms and policy. If you are under 18, your parent or guardian must agree too.');

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === 'up') {
      const problem = signUpProblem({ name, email, password });
      if (problem) {
        setError(problem);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!country) {
        setError('Please choose your country.');
        return;
      }
      if (!agreed) {
        askToAgree();
        return;
      }
      void finish(auth.signUp({ name, email, password, country }));
    } else {
      void finish(auth.signIn({ email, password }));
    }
  };

  const handleGoogleSignIn = (): void => {
    setError(null);
    setNotice(null);
    if (mode === 'up' && !agreed) {
      askToAgree();
      return;
    }
    void finish(auth.signInWithGoogle());
  };

  const switchMode = (next: Mode): void => {
    setMode(next);
    if (next !== mode) {
      setPassword('');
      setConfirmPassword('');
    }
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

        <BrandLogo />

        <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-display text-headline-md text-ink-primary">
              {mode === 'in' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="font-body text-body-md text-ink-secondary">
              {mode === 'in'
                ? 'Sign in to see your balance and entries.'
                : 'Your country sets the currency you see.'}
            </p>
          </div>

          {/* Sign in / Sign up toggle */}
          <div className="grid grid-cols-2 gap-gutter-xs rounded-lg bg-surface-paper border-2 border-ink-primary shadow-comic-sm p-1">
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
                className={`press inline-flex items-center justify-center rounded py-gutter-sm min-h-[44px] font-label text-label-lg ${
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
                placeholder={mode === 'up' ? 'At least 8 characters' : 'Your password'}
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
                  <span className="font-label text-label-md text-ink-secondary">
                    Country
                    {country && (
                      <span className="text-ink-primary">
                        {', '}{currencyForCountry(country)} ({currencySymbol(currencyForCountry(country))})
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

                <div className="flex items-start gap-gutter-md rounded-md bg-mint-sage p-gutter-md font-body text-body-sm text-ink-primary">
                  <Icon name="warning" className="text-title-md shrink-0" />
                  <p>
                    <b>An email account is only on this {isNative ? 'phone' : HERE}.</b> There is no password reset,
                    and {isNative ? 'uninstalling the app' : 'clearing your browser data'} deletes your entries. To
                    keep them safe and use them on other devices, sign up with Google below.
                  </p>
                </div>

                <label className="flex items-start gap-gutter-md font-body text-body-sm text-ink-primary">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-px w-5 h-5 shrink-0 accent-light-primary"
                  />
                  I am 13 or older, and I agree to the Terms & Conditions and Privacy Policy. If I am under
                  18, my parent or guardian has read them and agrees too.
                </label>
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
              <Icon name={mode === 'in' ? 'login' : 'person'} className="text-title-md" />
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
                Google sign-in is not available right now.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-md font-body text-body-sm text-ink-secondary text-center">
            {mode === 'in' && (
              <p>
                New to Pocmon? Continuing with Google creates an account and means that you agree to the
                pages below. You must be 13 or older. If you are under 18, ask your parent or guardian first.
              </p>
            )}
            <p>
              <button type="button" onClick={() => onLegal('terms')} className="font-bold underline">
                Terms & Conditions
              </button>
              {' and '}
              <button type="button" onClick={() => onLegal('privacy')} className="font-bold underline">
                Privacy Policy
              </button>
            </p>
            <p>
              Email accounts are stored only in this {HERE}. The password does not stop other people who
              use this {HERE} from reading your entries. Google accounts sync across your devices.
            </p>
          </div>
        </div>
    </div>
  );
}
