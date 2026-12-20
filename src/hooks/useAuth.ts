import { useCallback, useEffect, useMemo, useState } from 'react';
import type { UserAccount } from '../types';
import {
  loadUsers,
  saveUsers,
  loadSession,
  saveSession,
  saveFinanceData,
  financeDataExists,
} from '../utils/storage';
import { hashPassword, verifyPassword } from '../utils/hash';
import { isValidEmail } from '../utils/validation';
import { createId } from '../utils/id';
import { buildDemoFinanceData } from '../data/demo';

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
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (input: Credentials) => Promise<AuthResult>;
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

export function useAuth(): UseAuth {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    ensureSeed();
    const id = loadSession();
    if (id) setCurrentUser(loadUsers().find((u) => u.id === id) ?? null);
    setReady(true);
  }, []);

  const signIn = useCallback(async ({ email, password }: Credentials): Promise<AuthResult> => {
    const user = findByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, error: 'Email or password is incorrect.' };
    }
    saveSession(user.id);
    setCurrentUser(user);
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
        isDemo: false,
        onboarded: false,
      };
      saveUsers([...loadUsers(), user]);
      saveSession(user.id);
      setCurrentUser(user);
      return { ok: true };
    },
    [],
  );

  const persistUser = useCallback((next: UserAccount) => {
    saveUsers(loadUsers().map((u) => (u.id === next.id ? next : u)));
    setCurrentUser(next);
  }, []);

  const updateProfile = useCallback(
    async ({ name, country, dob, phone }: ProfileUpdate): Promise<AuthResult> => {
      if (!currentUser) return { ok: false, error: 'No profile is active.' };
      const trimmedName = name.trim();
      if (!trimmedName) return { ok: false, error: 'Enter your name.' };
      persistUser({
        ...currentUser,
        name: trimmedName,
        country: country?.trim() || undefined,
        dob: dob?.trim() || undefined,
        phone: phone?.trim() || undefined,
      });
      return { ok: true };
    },
    [currentUser, persistUser],
  );

  const finishOnboarding = useCallback(async () => {
    if (currentUser) persistUser({ ...currentUser, onboarded: true });
  }, [currentUser, persistUser]);

  const signOut = useCallback(async () => {
    saveSession(null);
    setCurrentUser(null);
  }, []);

  return useMemo(
    () => ({ currentUser, ready, signUp, signIn, updateProfile, signOut, finishOnboarding }),
    [currentUser, ready, signUp, signIn, updateProfile, signOut, finishOnboarding],
  );
}
