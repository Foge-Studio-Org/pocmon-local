import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { Badge, FinanceData, UserAccount } from '../../types';
import { COUNTRY_NAMES, currencyForCountry } from '../../utils/currency';
import type { UseAuth } from '../../hooks/useAuth';
import { Modal } from '../ui/Modal';
import { SectionCard } from '../ui/SectionCard';
import { Coin } from '../ui/Coin';
import { Icon } from '../ui/Icon';
import { Badges } from '../Badges';
import { ageFromISO, currencySymbol, formatLongDate, formatMonthYear, parseISODate, todayISO } from '../../utils/format';
import { prepareGooglePopup } from '../../utils/firebase';
import { downloadFile } from '../../utils/download';
import { HERE, useUnsavedGuard } from '../../utils/native';
import { readCopy } from '../../utils/storage';
import { firstNameOf } from '../../utils/greeting';

interface ProfileViewProps {
  user: UserAccount;
  auth: UseAuth;
  badges: Badge[];
  financeData: FinanceData;
  onRestore: (copy: FinanceData) => boolean;
  onSignOut: () => Promise<void>;
  onPrivacy: () => void;
  onTerms: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function accountKind(user: UserAccount): string {
  if (user.isDemo) return 'Demo account';
  if (user.authProvider === 'google') return 'Google account';
  if (user.email) return 'Email account';
  return 'This device only';
}

export function ProfileView({ user, auth, badges, financeData, onRestore, onSignOut, onPrivacy, onTerms, theme, onToggleTheme }: ProfileViewProps): JSX.Element {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [country, setCountry] = useState(user.country ?? '');
  const [dob, setDob] = useState(user.dob ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [restoreNote, setRestoreNote] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(prepareGooglePopup, []);

  // Once a date of birth is recorded it can't be changed.
  const dobLocked = Boolean(user.dob);

  useUnsavedGuard(
    editing &&
      (name !== user.name || country !== (user.country ?? '') || dob !== (user.dob ?? '') || phone !== (user.phone ?? '')),
  );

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
  const joined = user.joined ? parseISODate(user.joined) : null;

  const connectGoogle = async (): Promise<void> => {
    setConnecting(true);
    setError(null);
    const result = await auth.signInWithGoogle(financeData);
    if (!result.ok) setError(result.error ?? 'Could not connect Google.');
    setConnecting(false);
  };

  const downloadData = (): void => {
    // Undefined fields are left out of the file, so the password hash stays here.
    const contents = JSON.stringify({ profile: { ...user, passwordHash: undefined }, ...financeData }, null, 2);
    downloadFile(`pocmon-${todayISO()}.json`, contents, 'application/json').catch(() =>
      setRestoreNote('Your data was not saved. Try again, or choose another folder.'),
    );
  };

  const restoreData = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const copy = readCopy(await file.text().catch(() => ''));
    // Lets the same file be chosen again.
    input.value = '';
    if (!copy) setRestoreNote('That file has no Pocmon entries. Choose a file you saved with Download my data.');
    else if (onRestore(copy)) setRestoreNote('Your copy was restored. Anything already here was kept as it was.');
    else setRestoreNote('Everything in that copy is already here.');
  };

  const closeDelete = useCallback((): void => setConfirmingDelete(false), []);

  const deleteAccount = async (): Promise<void> => {
    setDeleting(true);
    setDeleteError(null);
    const result = await auth.deleteAccount();
    if (!result.ok) setDeleteError(result.error ?? 'Your account was not deleted.');
    setDeleting(false);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
        <div className="flex flex-col gap-gutter-xl min-w-0">
          <SectionCard title="Your profile" icon="person">
            <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-lg">
              <Coin name={firstNameOf(user.name)} detail={joined ? formatMonthYear(joined) : undefined} className="w-36 h-36" />
              <div className="flex flex-col min-w-0 max-w-full">
                <span className="font-display text-headline-sm text-ink-primary truncate">{user.name}</span>
                <span className="font-mono text-body-sm text-ink-secondary truncate">
                  {user.email || 'No email on this profile'}
                </span>
                {joined && (
                  <span className="font-body text-body-sm text-ink-secondary">With Pocmon since {formatMonthYear(joined)}</span>
                )}
                <span className="mt-gutter-xs inline-flex items-center gap-gutter-xs self-start comic-badge rounded-full bg-mint-cream text-ink-primary px-gutter-md py-gutter-xs font-label text-label-sm">
                  <Icon name="id_card" className="text-body-md" />
                  {accountKind(user)}
                </span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Appearance" icon={theme === 'dark' ? 'sun' : 'moon'}>
            <button
              type="button"
              onClick={onToggleTheme}
              className="comic-btn press self-start px-gutter-lg py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="text-title-md" />
              Switch to {theme === 'dark' ? 'light' : 'dark'} mode
            </button>
          </SectionCard>

          <SectionCard title="Personal details" icon="id_card">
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
                          {', '}{currency} ({currencySymbol(currency)})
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
                    <Icon name="check" className="text-title-md" />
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
                        ? `${user.country}, ${currencyForCountry(user.country)} (${currencySymbol(currencyForCountry(user.country))})`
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
        </div>
        <div className="flex flex-col gap-gutter-xl min-w-0">
          <SectionCard title="Badges" icon="medal">
            <Badges badges={badges} />
          </SectionCard>

          {user.authProvider !== 'google' && (
            <SectionCard title="Sync across devices" icon="cloud">
              <div className="flex flex-col items-start gap-gutter-md">
                <p className="font-body text-body-md text-ink-secondary">
                  Connect a Google account to see your entries on your other devices. If that account
                  already has entries, you can choose which to keep. Your email account also stays in this{' '}
                  {HERE} with a copy of the entries, until you sign in to it and delete it.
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
                  {connecting ? 'Connecting…' : 'Connect Google account'}
                </button>
                {!auth.firebaseConfigured && (
                  <p className="font-body text-body-sm text-ink-secondary">
                    Google sync is not available right now.
                  </p>
                )}
              </div>
            </SectionCard>
          )}

          {user.authProvider === 'google' && (
            <p className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-ink-secondary">
              <Icon name="cloud" className="text-title-md" />
              Google account connected
            </p>
          )}

          <SectionCard title="Your data" icon="shield">
            <p className="font-body text-body-md text-ink-secondary">
              Download a copy of your profile, entries and plans, and keep it somewhere safe. Restoring a copy
              adds the entries and plans that are missing here.
            </p>
            <div className="flex flex-wrap gap-gutter-md">
              <button
                type="button"
                onClick={downloadData}
                className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px]"
              >
                <Icon name="arrow_downward" className="text-title-md" />
                Download my data
              </button>
              <label className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px] cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2">
                <Icon name="history" className="text-title-md" />
                Restore a copy
                <input type="file" accept=".json,application/json" onChange={(e) => void restoreData(e)} className="sr-only" />
              </label>
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmingDelete(true);
                }}
                className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px] text-light-error"
              >
                <Icon name="delete" className="text-title-md" />
                Delete account
              </button>
            </div>
            <p role="status" className="font-body text-body-sm text-ink-secondary">
              {restoreNote}
            </p>
          </SectionCard>
        </div>
      </div>

      {confirmingDelete && (
        <Modal title="Delete your account?" onClose={closeDelete}>
          <p className="font-body text-body-md text-ink-secondary">
            {user.authProvider === 'google'
              ? `This deletes the profile and entries of this Google account from the cloud and from this ${HERE}. If you connected it from an email account, that account keeps its own copy here until you sign in to it and delete it too. Google will ask you to choose your account first.`
              : `This deletes your profile and all of your entries from this ${HERE}. Other accounts here are not affected.`}{' '}
            It cannot be undone.
          </p>
          {deleteError && (
            <p role="alert" className="font-body text-body-sm text-ink-primary bg-mint-cream border-2 border-ink-primary rounded-md px-gutter-md py-gutter-sm">
              {deleteError}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={closeDelete}
              disabled={deleting}
              className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void deleteAccount()}
              disabled={deleting}
              className="comic-btn press px-gutter-lg py-gutter-md text-label-lg min-h-[44px] text-light-error disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {deleting ? 'Deleting…' : 'Delete account'}
            </button>
          </div>
        </Modal>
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
          onClick={() => {
            setSigningOut(true);
            void onSignOut().finally(() => setSigningOut(false));
          }}
          disabled={signingOut}
          className="comic-btn press self-start bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px] disabled:opacity-60"
        >
          <Icon name="logout" className="text-title-md" />
          {signingOut ? 'Logging out…' : 'Log out'}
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
