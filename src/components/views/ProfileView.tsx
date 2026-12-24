import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Badge, FinanceData, UserAccount } from '../../types';
import { COUNTRY_NAMES, currencyForCountry } from '../../utils/currency';
import type { UseAuth } from '../../hooks/useAuth';
import { SectionCard } from '../ui/SectionCard';
import { Icon } from '../ui/Icon';
import { Badges } from '../Badges';
import { ageFromISO, currencySymbol, formatLongDate, todayISO } from '../../utils/format';

interface ProfileViewProps {
  user: UserAccount;
  auth: UseAuth;
  badges: Badge[];
  financeData: FinanceData;
  onPrivacy: () => void;
  onTerms: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function accountKind(user: UserAccount): string {
  if (user.isDemo) return 'Demo account';
  if (user.email) return 'Email account';
  return 'Local profile';
}

export function ProfileView({ user, auth, badges, financeData, onPrivacy, onTerms, theme, onToggleTheme }: ProfileViewProps): JSX.Element {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [country, setCountry] = useState(user.country ?? '');
  const [dob, setDob] = useState(user.dob ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [connecting, setConnecting] = useState(false);

  // Once a date of birth is recorded it can't be changed.
  const dobLocked = Boolean(user.dob);

  const startEditing = (): void => {
    setName(user.name);
    setCountry(user.country ?? '');
    setDob(user.dob ?? '');
    setPhone(user.phone ?? '');
    setError(null);
    setSaved(false);
    setEditing(true);
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    void auth
      .updateProfile({
        name,
        country,
        phone,
        // Never allow changing an existing DOB.
        dob: dobLocked ? user.dob : dob,
      })
      .then((result) => {
        if (result.ok) {
          setSaved(true);
          setError(null);
          setEditing(false);
        } else {
          setError(result.error ?? 'Could not save your profile.');
        }
      });
  };

  const currency = country ? currencyForCountry(country) : null;
  const age = user.dob ? ageFromISO(user.dob) : null;

  const connectGoogle = async (): Promise<void> => {
    setConnecting(true);
    setError(null);
    const result = await auth.signInWithGoogle(financeData);
    if (!result.ok) setError(result.error ?? 'Could not connect Google.');
    setConnecting(false);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <SectionCard title="Your profile" icon="account_circle">
        <div className="flex items-center gap-gutter-lg">
          <span className="comic-badge w-16 h-16 rounded-full bg-mint-sage text-ink-primary shrink-0 font-display text-headline-md">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-display text-headline-sm text-ink-primary truncate">{user.name}</span>
            <span className="font-mono text-body-sm text-ink-secondary truncate">
              {user.email || 'No email on this profile'}
            </span>
            <span className="mt-gutter-xs inline-flex items-center gap-gutter-xs self-start comic-badge rounded-full bg-mint-cream text-ink-primary px-gutter-md py-gutter-xs font-label text-label-sm">
              <Icon name="badge" className="text-body-md" />
              {accountKind(user)}
            </span>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Appearance" icon={theme === 'dark' ? 'light_mode' : 'dark_mode'}>
        <button
          type="button"
          onClick={onToggleTheme}
          className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} className="text-title-md" />
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
      </SectionCard>

      <SectionCard title="Edit details" icon="manage_accounts">
        {editing ? (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-ink-secondary">
                  Country
                  {currency && (
                    <span className="text-ink-primary">
                      {' '}· {currency} ({currencySymbol(currency)})
                    </span>
                  )}
                </span>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none"
                >
                  <option value="">Not set</option>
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
                  disabled={dobLocked}
                  autoComplete="bday"
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full rounded-md px-gutter-lg py-gutter-md font-mono text-body-md text-ink-primary outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
                {dobLocked && (
                  <span className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-ink-secondary">
                    <Icon name="lock" className="text-body-md" />
                    Date of birth can't be changed once set.
                  </span>
                )}
              </label>
            </div>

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

            {error && (
              <p
                role="alert"
                className="font-body text-body-sm text-mint-cream bg-ink-primary border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm"
              >
                {error}
              </p>
            )}

            <div className="flex items-center gap-gutter-sm">
              <button
                type="submit"
                className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
              >
                <Icon name="save" className="text-title-md" />
                Save changes
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                }}
                className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <dl className="flex flex-col gap-gutter-sm">
              <DetailRow label="Name" value={user.name} />
              <DetailRow
                label="Country"
                value={
                  user.country
                    ? `${user.country} · ${currencyForCountry(user.country)} (${currencySymbol(currencyForCountry(user.country))})`
                    : 'Not set'
                }
              />
              <DetailRow label="Phone" value={user.phone || 'Not set'} />
              <DetailRow
                label="Date of birth"
                value={user.dob ? formatLongDate(user.dob) : 'Not set'}
              />
              <DetailRow label="Age" value={age !== null ? `${age} years` : 'Not set'} />
            </dl>

            {saved && (
              <p className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-ink-secondary">
                <Icon name="check_circle" className="text-title-md" />
                Profile saved.
              </p>
            )}

            <button
              type="button"
              onClick={startEditing}
              className="comic-btn comic-cta press self-start px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="edit" className="text-title-md" />
              Edit details
            </button>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Milestones & badges" icon="military_tech">
        <Badges badges={badges} />
      </SectionCard>

      {user.authProvider !== 'google' && (
        <SectionCard title="Sync across devices" icon="cloud_sync">
          <div className="flex flex-col items-start gap-gutter-md">
            <p className="font-body text-body-md text-ink-secondary">
              Connect Google to keep your finance data available on your other devices.
              Your local data will be imported automatically only if the cloud account is empty.
            </p>
            {error && (
              <p role="alert" className="font-body text-body-sm text-ink-primary bg-mint-cream border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => void connectGoogle()}
              disabled={connecting || !auth.firebaseConfigured}
              className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Icon name="login" className="text-title-md" />
              {connecting ? 'Connecting…' : 'Connect Google & sync'}
            </button>
            {!auth.firebaseConfigured && (
              <p className="font-body text-body-sm text-ink-secondary">
                Add your Firebase project settings to enable Google sync.
              </p>
            )}
          </div>
        </SectionCard>
      )}

      {user.authProvider === 'google' && (
        <p className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-ink-secondary">
          <Icon name="cloud_done" className="text-title-md" />
          Google account connected
        </p>
      )}

      <div className="flex flex-wrap items-center gap-gutter-md">
        <button
          type="button"
          onClick={onPrivacy}
          className="comic-btn press self-start bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="shield" className="text-title-md" />
          Privacy
        </button>
        <button
          type="button"
          onClick={onTerms}
          className="comic-btn press self-start bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="description" className="text-title-md" />
          Terms &amp; Conditions
        </button>
        <button
          type="button"
          onClick={() => auth.signOut()}
          className="comic-btn press self-start bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="logout" className="text-title-md" />
          Log out
        </button>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-gutter-md border-b-2 border-dashed border-ink-primary/20 pb-gutter-sm last:border-0 last:pb-0">
      <dt className="font-label text-label-md text-ink-secondary">{label}</dt>
      <dd className="font-mono text-body-md text-ink-primary text-right">{value}</dd>
    </div>
  );
}
