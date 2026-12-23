import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import type { FinanceData, UserAccount } from '../types';
import {
  loadUsers,
  saveUsers,
  loadSession,
  saveSession,
  saveFinanceData,
  financeDataExists,
  savePendingGoogleImport,
  clearPendingGoogleImport,
} from '../utils/storage';
import { hashPassword, verifyPassword } from '../utils/hash';
import { isValidEmail } from '../utils/validation';
import { createId } from '../utils/id';
import { buildDemoFinanceData } from '../data/demo';
import {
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
  dob?: string;
  phone?: string;
}

/** Editable profile fields (used by the Profile page). */
export interface ProfileUpdate {
  name: string;
  country?: string;
  dob?: string;
  phone?: string;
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
  finishOnboarding: () => Promise<void>;
}

// Pre-seeded local account. Its sample ledger is written on first run so the
// app opens populated. Everything lives in this browser's localStorage.
const SEED_EMAIL = 'vishalkannan4448@gmail.com';
const SEED_PASSWORD = 'vishal2010';
const SEED_USER: UserAccount = {
  id: 'local-vishal',
  name: 'Vishal',
  email: SEED_EMAIL,
  passwordHash: hashPassword(SEED_PASSWORD),
  country: 'India',
  authProvider: 'local',
  isDemo: false,
  onboarded: true,
};

// Marks that the one-time sample seed has run, so clearing the seed account's
// data (which removes its storage key) doesn't make it reappear on reload.
const SEEDED_KEY = 'moneywise.seeded';

/** Make sure the seed account and its sample data exist locally. */
function ensureSeed(): void {
  const users = loadUsers();
  if (!users.some((u) => u.email.toLowerCase() === SEED_EMAIL)) {
    saveUsers([...users, SEED_USER]);
  }
  try {
    if (localStorage.getItem(SEEDED_KEY) === null) {
      if (!financeDataExists(SEED_USER.id)) {
        saveFinanceData(SEED_USER.id, buildDemoFinanceData());
      }
      localStorage.setItem(SEEDED_KEY, '1');
    }
  } catch {
    /* storage unavailable — skip seeding */
  }
}

function findByEmail(email: string): UserAccount | undefined {
  const e = email.trim().toLowerCase();
  return loadUsers().find((u) => u.email.toLowerCase() === e);
}

function messageForError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error.';
}

export function useAuth(): UseAuth {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    ensureSeed();
    const loadLocalSession = (): void => {
      const id = loadSession();
      setCurrentUser(id ? loadUsers().find((u) => u.id === id) ?? null : null);
    };
    if (!firebaseAuth) {
      loadLocalSession();
      setReady(true);
      return;
    }

    let active = true;
    const unsubscribe = subscribeToFirebaseAuth(
      (firebaseUser: User | null) => {
        if (!active) return;
        if (!firebaseUser) {
          loadLocalSession();
          setReady(true);
          return;
        }
        saveSession(null);
        const account = googleAccount(firebaseUser);
        setCurrentUser(account);
        void loadCloudUserProfile(firebaseUser.uid).then((profile) => {
          if (!active) return;
          setCurrentUser({ ...account, ...profile });
          setAuthError(null);
          setReady(true);
        }).catch((error: unknown) => {
          if (!active) return;
          setAuthError(`Could not load your Firebase profile: ${messageForError(error)}`);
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
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async ({ email, password }: Credentials): Promise<AuthResult> => {
    const user = findByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, error: 'Email or password is incorrect.' };
    }
    saveSession(user.id);
    setCurrentUser(user);
    setAuthError(null);
    return { ok: true };
  }, []);

  const signUp = useCallback(
    async ({ name, email, password, country, dob, phone }: SignUpInput): Promise<AuthResult> => {
      const trimmedName = name.trim();
      if (!trimmedName) return { ok: false, error: 'Enter your name.' };
      if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
      if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
      if (findByEmail(email)) {
        return { ok: false, error: 'That email is already registered. Try signing in instead.' };
      }
      const user: UserAccount = {
        id: createId('user'),
        name: trimmedName,
        email: email.trim(),
        passwordHash: hashPassword(password),
        country: country?.trim() || undefined,
        dob: dob?.trim() || undefined,
        phone: phone?.trim() || undefined,
        authProvider: 'local',
        isDemo: false,
        onboarded: false,
      };
      saveUsers([...loadUsers(), user]);
      saveSession(user.id);
      setCurrentUser(user);
      setAuthError(null);
      return { ok: true };
    },
    [],
  );

  const signInWithGoogle = useCallback(async (localData?: FinanceData): Promise<AuthResult> => {
    if (!firebaseConfigured) {
      return {
        ok: false,
        error: 'Google sign-in is not configured yet. Add your Firebase web app settings to .env.local.',
      };
    }
    setAuthError(null);
    if (localData) {
      try {
        savePendingGoogleImport(localData);
      } catch (error) {
        return {
          ok: false,
          error: `Could not preserve this device's data for sync: ${messageForError(error)}`,
        };
      }
    }

    try {
      await signInWithGooglePopup();
      return { ok: true };
    } catch (error) {
      let message = messageForError(error);
      if (localData) {
        try {
          clearPendingGoogleImport();
        } catch {
          message += ' The temporary local-data copy could not be cleared.';
        }
      }
      return { ok: false, error: message };
    }
  }, []);

  const persistUser = useCallback((next: UserAccount) => {
    if (next.authProvider !== 'google') {
      saveUsers(loadUsers().map((u) => (u.id === next.id ? next : u)));
    }
    setCurrentUser(next);
  }, []);

  const updateProfile = useCallback(
    async ({ name, country, dob, phone }: ProfileUpdate): Promise<AuthResult> => {
      if (!currentUser) return { ok: false, error: 'No profile is active.' };
      const trimmedName = name.trim();
      if (!trimmedName) return { ok: false, error: 'Enter your name.' };
      const next = {
        ...currentUser,
        name: trimmedName,
        country: country?.trim() || undefined,
        dob: dob?.trim() || undefined,
        phone: phone?.trim() || undefined,
      };
      if (currentUser.authProvider === 'google') {
        try {
          await saveCloudUserProfile(currentUser.id, {
            name: next.name,
            country: next.country ?? '',
            dob: next.dob ?? '',
            phone: next.phone ?? '',
          });
        } catch (error) {
          return { ok: false, error: messageForError(error) };
        }
      }
      persistUser(next);
      return { ok: true };
    },
    [currentUser, persistUser],
  );

  const finishOnboarding = useCallback(async () => {
    if (!currentUser) return;
    if (currentUser.authProvider === 'google') {
      try {
        await saveCloudUserProfile(currentUser.id, { onboarded: true });
      } catch (error) {
        setAuthError(`Could not save onboarding status: ${messageForError(error)}`);
        return;
      }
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
    }
    saveSession(null);
    setCurrentUser(null);
  }, [currentUser]);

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
      finishOnboarding,
    }),
    [currentUser, ready, authError, signUp, signIn, signInWithGoogle, updateProfile, signOut, finishOnboarding],
  );
}
