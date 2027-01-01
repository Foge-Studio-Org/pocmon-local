import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { UseAuth } from '../hooks/useAuth';
import { formatLongDate, todayISO } from '../utils/format';
import { loadAgeRefused } from '../utils/storage';
import { birthDateProblem, isTooYoung } from '../utils/validation';
import { BrandLogo } from './BrandLogo';

/**
 * Asked once for every account, before anything else. Google Play wants this question to be neutral,
 * so neither the screen nor the sign-up form may say which age is needed.
 */
export function AgeCheck({ auth }: { auth: UseAuth }): JSX.Element {
  const [dob, setDob] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { currentUser: user, refuseAge } = auth;
  const refused = loadAgeRefused() || isTooYoung(user?.dob ?? '');

  // A new account does not get a second try straight after a refusal.
  useEffect(() => {
    if (refused) void refuseAge();
  }, [refused, refuseAge]);

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!user) return;
    if (!isTooYoung(dob)) {
      const problem = birthDateProblem(dob);
      setError(problem);
      if (problem) return;
    }
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    if (isTooYoung(dob)) {
      await refuseAge();
      return;
    }
    const result = await auth.updateProfile({ name: user.name, country: user.country, dob });
    setBusy(false);
    if (!result.ok) setError(result.error ?? 'Your date of birth was not saved. Please try again.');
  };

  return (
    <Page title={confirming ? 'Is this right?' : 'When were you born?'}>
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-gutter-lg">
        {confirming ? (
          <p className="font-body text-body-md">
            You were born on <b>{formatLongDate(dob)}</b>. You cannot change this later.
          </p>
        ) : (
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-ink-secondary">Date of birth</span>
            <input
              type="date"
              value={dob}
              max={todayISO()}
              autoComplete="bday"
              onChange={(e) => {
                setDob(e.target.value);
                setError(null);
              }}
              className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
            />
            <span className="font-body text-body-sm text-ink-secondary">
              We ask everyone once. It is saved in your profile, and other people who use Pocmon cannot see it.
            </span>
          </label>
        )}
        {error && (
          <p role="alert" className="font-body text-body-sm text-light-error">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-gutter-md">
          <button type="submit" disabled={busy} className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]">
            {busy ? 'Please wait…' : confirming ? 'Yes, continue' : 'Continue'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              if (confirming) setConfirming(false);
              else void auth.signOut();
            }}
            className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
          >
            {confirming ? 'Change it' : 'Log out'}
          </button>
        </div>
      </form>
    </Page>
  );
}

export function AgeRefused({ onClose }: { onClose: () => void }): JSX.Element {
  return (
    <Page title="Sorry, you can’t use Pocmon">
      <p role="status" className="font-body text-body-md">
        We can’t open an account for you with that date of birth. If we made a mistake, ask a parent or guardian to
        email us at <b className="break-words">fogestudio.support@gmail.com</b>.
      </p>
      <button type="button" onClick={onClose} className="comic-btn comic-cta press self-start px-gutter-xl py-gutter-md text-label-lg min-h-[44px]">
        Back to home
      </button>
    </Page>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <main className="min-h-screen bg-mint-cream text-ink-primary flex items-center justify-center p-page-margin-mobile">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        <BrandLogo />
        <h1 className="font-display text-headline-md">{title}</h1>
        {children}
      </div>
    </main>
  );
}
