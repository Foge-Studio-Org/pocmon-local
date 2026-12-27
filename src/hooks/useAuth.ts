import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { FinanceData, UserAccount } from '../types';
import {
  loadUsers,
  saveUsers,
  loadSession,
  saveSession,
  saveFinanceData,
  clearAccountData,
  clearGoogleCopies,
  savePendingGoogleImport,
  clearPendingGoogleImport,
  clearUnclaimedGoogleImport,
  watchSession,
  loadAttempts,
  saveAttempts,
  loadAgeRefused,
  loadFinanceData,
  saveAgeRefused,
} from '../utils/storage';
import { hashPassword, isLegacyHash, verifyPassword, wrapLegacyHash } from '../utils/hash';
import { afterWrongPassword, minutesToWait } from '../utils/attempts';
import { birthDateProblem, isTooYoung, signUpProblem } from '../utils/validation';
import { createId } from '../utils/id';
import { todayISO } from '../utils/format';
import { buildDemoFinanceData } from '../data/demo';
import { HERE } from '../utils/native';
import { closeNotifications } from './useSystemNotifications';
import {
  deleteCloudData,
  deleteEmptyAccount,
  deleteSignInRecord,
  firebaseAuth,
  firebaseConfigured,
  googleAccount,
  loadCloudUserProfile,
  saveCloudUserProfile,
  signInWithGooglePopup,
  signOutFromFirebase,
  subscribeToFirebaseAuth,
} from '../utils/firebase';

export interface AuthResult {
  ok: boolean;
  error?: string;
  /** A non-error message to show (unused locally, kept for UI parity). */
  notice?: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUpInput extends Credentials {
  name: string;
  country?: string;
}

/** Editable profile fields (used by the Profile page). */
export interface ProfileUpdate {
  name: string;
  country?: string;
  dob?: string;
}

export interface UseAuth {
  currentUser: UserAccount | null;
  ready: boolean;
  authError: string | null;
  firebaseConfigured: boolean;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (input: Credentials) => Promise<AuthResult>;
  signInWithGoogle: (localData?: FinanceData) => Promise<AuthResult>;
  updateProfile: (update: ProfileUpdate) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<AuthResult>;
  finishOnboarding: () => Promise<void>;
  /** The signed-in account still has to give a date of birth. */
  needsAge: boolean;
  /** Someone was just refused for their age. */
  ageRefused: boolean;
  refuseAge: () => Promise<void>;
  closeAgeRefused: () => void;
}

/** Add a made-up test account with sample entries. Development server only. */
async function ensureTestAccount(): Promise<void> {
  const email = 'test@example.com';
  if (findByEmail(email)) return;
  const passwordHash = await hashPassword('pocmon-test');
  // Checked again because another call may have added it while hashing.
  if (findByEmail(email)) return;
  const user: UserAccount = {
    id: 'local-test',
    name: 'Test',
    email,
    passwordHash,
    country: 'India',
    dob: '2008-01-15',
    authProvider: 'local',
    isDemo: false,
    onboarded: true,
  };
  saveUsers([...loadUsers(), user]);
  saveFinanceData(user.id, buildDemoFinanceData());
}

/** Pocmon kept an optional phone number until version 1.5. Remove any that is still in this browser. */
function removeOldPhoneNumbers(): void {
  const users: (UserAccount & { phone?: unknown })[] = loadUsers();
  if (users.some((u) => 'phone' in u)) saveUsers(users.map(({ phone: _phone, ...user }) => user));
}

/** Protect records that still hold the old checksum, for people who stay signed in. */
async function protectOldPasswords(): Promise<void> {
  if (!crypto.subtle) return;
  for (const { id, passwordHash: old } of loadUsers()) {
    if (!old) continue;
    const wrapped = await wrapLegacyHash(old);
    if (wrapped === old) continue;
    // A sign-in may have replaced the record in the meantime, so check it is still the old one.
    saveUsers(
      loadUsers().map((u) =>
        u.id === id && u.passwordHash === old ? { ...u, passwordHash: wrapped } : u,
      ),
    );
  }
}

function findByEmail(email: string): UserAccount | undefined {
  const e = email.trim().toLowerCase();
  return loadUsers().find((u) => u.email.toLowerCase() === e);
}

/** Shown when the browser refuses to save, so nobody trusts an account that will be gone on reload. */
const STORAGE_ERROR =
  `This ${HERE} could not save it, because its storage is full or blocked. Make space or allow it to store data, and try again.`;

function messageForError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error.';
}

export function useAuth(): UseAuth {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [ageRefused, setAgeRefused] = useState(false);
  // Google account whose profile could not be read, so it must not be written back incomplete.
  const unreadProfileRef = useRef<string | null>(null);

  useEffect(() => {
    if (import.meta.env.DEV) void ensureTestAccount();
    removeOldPhoneNumbers();
    void protectOldPasswords();
    const loadLocalSession = (): void => {
      const id = loadSession();
      setCurrentUser(id ? loadUsers().find((u) => u.id === id) ?? null : null);
    };
    // Follow email accounts across tabs. Firebase does this for Google accounts.
    const stopWatching = watchSession(() => {
      if (!firebaseAuth?.currentUser) loadLocalSession();
    });
    if (!firebaseAuth) {
      loadLocalSession();
      setReady(true);
      return stopWatching;
    }

    let active = true;
    const unsubscribe = subscribeToFirebaseAuth(
      (firebaseUser: User | null) => {
        if (!active) return;
        if (!firebaseUser) {
          clearGoogleCopies();
          loadLocalSession();
          setReady(true);
          return;
        }
        saveSession(null);
        const account = googleAccount(firebaseUser);
        // The person may have logged out or switched accounts while the profile was loading.
        const isCurrent = (): boolean => active && firebaseAuth?.currentUser?.uid === account.id;
        setReady(false);
        void loadCloudUserProfile(account.id).then((profile) => {
          if (!isCurrent()) return;
          unreadProfileRef.current = null;
          setCurrentUser({ ...account, ...profile });
          setAuthError(null);
          setReady(true);
        }).catch(() => {
          if (!isCurrent()) return;
          unreadProfileRef.current = account.id;
          // Most likely offline. Skip the welcome, which is for new accounts.
          setCurrentUser({ ...account, onboarded: true });
          setReady(true);
        });
      },
      (error: Error) => {
        if (!active) return;
        setAuthError(`Could not restore Google sign-in: ${error.message}`);
        loadLocalSession();
        setReady(true);
      },
    );

    return () => {
      active = false;
      stopWatching();
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async ({ email, password }: Credentials): Promise<AuthResult> => {
    if (!email.trim()) return { ok: false, error: 'Enter your email address.' };
    if (!password) return { ok: false, error: 'Enter your password.' };
    // shortcut: this browser holds both the limit and the accounts, so someone with developer
    // tools can clear it. Move email accounts to a server for a limit that holds.
    let user = findByEmail(email);
    // Emails without an account share one count.
    const attemptsId = user?.id ?? 'unknown';
    const wait = minutesToWait(loadAttempts(attemptsId), Date.now());
    if (wait > 0) {
      return { ok: false, error: `Too many wrong passwords. Try again in ${wait} ${wait === 1 ? 'minute' : 'minutes'}.` };
    }
    try {
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        saveAttempts(attemptsId, afterWrongPassword(loadAttempts(attemptsId), Date.now()));
        return { ok: false, error: 'Email or password is incorrect.' };
      }
      saveAttempts(attemptsId, null);
      if (isLegacyHash(user.passwordHash)) {
        const upgraded = { ...user, passwordHash: await hashPassword(password) };
        saveUsers(loadUsers().map((u) => (u.id === upgraded.id ? upgraded : u)));
        user = upgraded;
      }
    } catch {
      return { ok: false, error: 'Your password could not be checked. Open Pocmon over HTTPS and try again.' };
    }
    saveSession(user.id);
    setCurrentUser(user);
    setAuthError(null);
    return { ok: true };
  }, []);

  const signUp = useCallback(
    async ({ name, email, password, country }: SignUpInput): Promise<AuthResult> => {
      const trimmedName = name.trim();
      const problem = signUpProblem({ name, email, password });
      if (problem) return { ok: false, error: problem };
      let passwordHash: string;
      try {
        passwordHash = await hashPassword(password);
      } catch {
        return { ok: false, error: 'Your password could not be protected. Open Pocmon over HTTPS and try again.' };
      }
      if (findByEmail(email)) {
        return { ok: false, error: 'That email is already registered. Try signing in instead.' };
      }
      const user: UserAccount = {
        id: createId('user'),
        name: trimmedName,
        email: email.trim(),
        passwordHash,
        country: country?.trim() || undefined,
        joined: todayISO(),
        authProvider: 'local',
        isDemo: false,
        onboarded: false,
      };
      if (!saveUsers([...loadUsers(), user])) return { ok: false, error: `Your account was not created. ${STORAGE_ERROR}` };
      saveSession(user.id);
      setCurrentUser(user);
      setAuthError(null);
      // Browsers may delete saved data when space runs low, and this account has no other copy.
      void navigator.storage?.persist?.();
      return { ok: true };
    },
    [],
  );

  const signInWithGoogle = useCallback(async (localData?: FinanceData): Promise<AuthResult> => {
    if (!firebaseConfigured) {
      return {
        ok: false,
        error: 'Google sign-in is not available right now.',
      };
    }
    setAuthError(null);
    if (!localData) clearUnclaimedGoogleImport();
    else if (!savePendingGoogleImport(localData)) {
      return { ok: false, error: `Your entries cannot be copied to Google yet. ${STORAGE_ERROR}` };
    }

    try {
      await signInWithGooglePopup();
      return { ok: true };
    } catch (error) {
      if (localData) clearPendingGoogleImport();
      return { ok: false, error: messageForError(error) };
    }
  }, []);

  /** Returns false if the browser did not save it. */
  const persistUser = useCallback((next: UserAccount): boolean => {
    setCurrentUser(next);
    return (
      next.authProvider === 'google' ||
      // Keep the stored password record: it may be newer than the one in state.
      saveUsers(loadUsers().map((u) => (u.id === next.id ? { ...next, passwordHash: u.passwordHash } : u)))
    );
  }, []);

  const updateProfile = useCallback(
    async ({ name, country, dob }: ProfileUpdate): Promise<AuthResult> => {
      if (!currentUser) return { ok: false, error: 'No profile is active.' };
      const trimmedName = name.trim();
      if (!trimmedName) return { ok: false, error: 'Enter your name.' };
      const problem = dob && dob !== currentUser.dob ? birthDateProblem(dob) : null;
      if (problem) return { ok: false, error: problem };
      const next = {
        ...currentUser,
        name: trimmedName,
        country: country?.trim() || undefined,
        dob: dob?.trim() || undefined,
      };
      if (currentUser.authProvider === 'google') {
        if (unreadProfileRef.current === currentUser.id) {
          return { ok: false, error: 'Your saved details could not be loaded, so nothing was changed. Check your connection, reload the page and try again.' };
        }
        try {
          await saveCloudUserProfile(currentUser.id, {
            name: next.name,
            country: next.country ?? '',
            dob: next.dob ?? '',
          });
        } catch (error) {
          return { ok: false, error: messageForError(error) };
        }
      }
      return persistUser(next) ? { ok: true } : { ok: false, error: `Your details were not saved. ${STORAGE_ERROR}` };
    },
    [currentUser, persistUser],
  );

  const finishOnboarding = useCallback(async () => {
    if (!currentUser) return;
    if (currentUser.authProvider === 'google') {
      // If this fails, for example offline, the welcome only shows once more next time.
      saveCloudUserProfile(currentUser.id, { onboarded: true }).catch(() => undefined);
    }
    persistUser({ ...currentUser, onboarded: true });
  }, [currentUser, persistUser]);

  const signOut = useCallback(async () => {
    if (currentUser?.authProvider === 'google' && firebaseAuth) {
      try {
        await signOutFromFirebase();
      } catch (error) {
        setAuthError(`Could not sign out: ${messageForError(error)}`);
        return;
      }
      clearGoogleCopies();
    }
    saveSession(null);
    void closeNotifications();
    setCurrentUser(null);
  }, [currentUser]);

  const deleteAccount = useCallback(async (): Promise<AuthResult> => {
    if (!currentUser) return { ok: false, error: 'No profile is active.' };
    if (currentUser.authProvider === 'google') {
      try {
        await deleteCloudData();
      } catch (error) {
        return { ok: false, error: `Your account was not deleted: ${messageForError(error)}` };
      }
      clearAccountData(currentUser.id);
      try {
        await deleteSignInRecord();
      } catch {
        // Log out, or this tab would upload the entries again.
        setAuthError('Your entries and profile were deleted, but your sign-in record was not. Continue with Google and delete the account again to remove it.');
        await signOutFromFirebase().catch(() => undefined);
      }
    } else {
      if (!saveUsers(loadUsers().filter((u) => u.id !== currentUser.id))) {
        return { ok: false, error: `Your account was not deleted. ${STORAGE_ERROR}` };
      }
      clearAccountData(currentUser.id);
    }
    saveSession(null);
    void closeNotifications();
    setCurrentUser(null);
    return { ok: true };
  }, [currentUser]);

  /** Sign out, and remove the account if it has no entries. One with entries is kept, in case of a mistake. */
  const refuseAge = useCallback(async (): Promise<void> => {
    if (!currentUser) return;
    if (!loadAgeRefused()) saveAgeRefused();
    setAgeRefused(true);
    if (currentUser.authProvider === 'google') {
      await deleteEmptyAccount().catch(() => undefined);
      await signOutFromFirebase().catch(() => undefined);
      clearPendingGoogleImport();
      clearGoogleCopies();
    } else if (loadFinanceData(currentUser.id).transactions.length === 0) {
      saveUsers(loadUsers().filter((u) => u.id !== currentUser.id));
      clearAccountData(currentUser.id);
    }
    saveSession(null);
    setCurrentUser(null);
  }, [currentUser]);

  const closeAgeRefused = useCallback(() => setAgeRefused(false), []);

  // A profile that could not be read, most likely offline, is asked about next time.
  const needsAge =
    currentUser !== null &&
    unreadProfileRef.current !== currentUser.id &&
    (!currentUser.dob || isTooYoung(currentUser.dob));

  return useMemo(
    () => ({
      currentUser,
      ready,
      authError,
      firebaseConfigured,
      signUp,
      signIn,
      signInWithGoogle,
      updateProfile,
      signOut,
      deleteAccount,
      finishOnboarding,
      needsAge,
      ageRefused,
      refuseAge,
      closeAgeRefused,
    }),
    [currentUser, ready, authError, signUp, signIn, signInWithGoogle, updateProfile, signOut, deleteAccount, finishOnboarding, needsAge, ageRefused, refuseAge, closeAgeRefused],
  );
}
