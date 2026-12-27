import { TRANSACTION_CATEGORIES } from '../types';
import type { FinanceData, TransactionCategory, UserAccount } from '../types';
import { parseISODate } from './format';
import type { Attempts } from './attempts';
import { EMPTY_DATA, hasFinanceData } from './merge';

const USERS_KEY = 'moneywise.users';
const SESSION_KEY = 'moneywise.session';
const DATA_PREFIX = 'moneywise.data.';
const UNSYNCED_PREFIX = 'moneywise.unsynced.';
const BADGES_PREFIX = 'moneywise.badges.';
const ATTEMPTS_KEY = 'moneywise.attempts';
const AGE_REFUSED_KEY = 'moneywise.age-refused';
const PENDING_GOOGLE_IMPORT_KEY = 'moneywise.pending-google-import';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Returns false when the browser did not keep the value, because storage is full or blocked. */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Run `onChange` when another tab changes one of `keys`. Returns a function that stops it. */
function watchKeys(keys: string[], onChange: () => void): () => void {
  const listener = (event: StorageEvent): void => {
    // The key is null when all storage was cleared.
    if (event.key === null || keys.includes(event.key)) onChange();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadUsers(): UserAccount[] {
  const users = read<unknown>(USERS_KEY, []);
  if (!Array.isArray(users)) return [];
  return users.filter(
    (u) => isRecord(u) && [u.id, u.name, u.email].every((field) => typeof field === 'string'),
  );
}

export function saveUsers(users: UserAccount[]): boolean {
  return write(USERS_KEY, users);
}

export function loadSession(): string | null {
  return read<string | null>(SESSION_KEY, null);
}

export function saveSession(userId: string | null): void {
  if (userId === null) remove(SESSION_KEY);
  else write(SESSION_KEY, userId);
}

function allAttempts(): Record<string, unknown> {
  const all = read<unknown>(ATTEMPTS_KEY, null);
  return isRecord(all) ? all : {};
}

/** Counted for each account, so signing in to one does not clear the count of another. */
export function loadAttempts(userId: string): Attempts {
  const saved = allAttempts()[userId];
  return isRecord(saved) && isAmount(saved.count) && isAmount(saved.until)
    ? { count: saved.count, until: saved.until }
    : { count: 0, until: 0 };
}

export function saveAttempts(userId: string, attempts: Attempts | null): void {
  const { [userId]: _old, ...others } = allAttempts();
  write(ATTEMPTS_KEY, attempts ? { ...others, [userId]: attempts } : others);
}

/** Whether someone was refused for their age here in the last day. */
export function loadAgeRefused(): boolean {
  return Date.now() < read<number>(AGE_REFUSED_KEY, 0);
}

// shortcut: kept on this device, so clearing the app's data removes it. Age needs an outside check to be certain.
export function saveAgeRefused(): void {
  write(AGE_REFUSED_KEY, Date.now() + 24 * 60 * 60 * 1000);
}

/** Run `onChange` when another tab signs in or out. */
export function watchSession(onChange: () => void): () => void {
  return watchKeys([SESSION_KEY], onChange);
}

/** Run `onChange` when another tab changes this account's entries. */
export function watchFinanceData(userId: string, onChange: () => void): () => void {
  return watchKeys([`${DATA_PREFIX}${userId}`, `${UNSYNCED_PREFIX}${userId}`], onChange);
}

const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && parseISODate(value) !== null;

const isCategory = (value: unknown): value is TransactionCategory =>
  (TRANSACTION_CATEGORIES as readonly unknown[]).includes(value);

/** Read a stored list, leaving out rows that `toRow` cannot use. */
function toRows<T>(
  value: unknown,
  toRow: (row: Record<string, unknown>, id: string, createdAt: number) => T | null,
): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row: unknown, i) => {
    if (!isRecord(row)) return [];
    const id = typeof row.id === 'string' && row.id ? row.id : `row-${i}`;
    return toRow(row, id, isAmount(row.createdAt) ? row.createdAt : i) ?? [];
  });
}

/**
 * Entries from storage or the cloud in the shape the app expects. One damaged row would
 * otherwise stop the app from opening, every time.
 */
export function normalizeFinanceData(value: unknown): FinanceData {
  if (!isRecord(value)) return EMPTY_DATA;
  const { goal, budget } = value;
  return {
    transactions: toRows(value.transactions, ({ date, type, category, amount, note }, id, createdAt) =>
      isDate(date) && isAmount(amount) && (type === 'in' || type === 'out')
        ? {
            id,
            date,
            type,
            category: isCategory(category) ? category : 'Other',
            amount,
            ...(typeof note === 'string' && note ? { note } : {}),
            createdAt,
          }
        : null,
    ),
    goal:
      isRecord(goal) && isAmount(goal.targetAmount) && isDate(goal.targetDate)
        ? { targetAmount: goal.targetAmount, targetDate: goal.targetDate }
        : null,
    budget: isRecord(budget) && isAmount(budget.monthlyLimit) ? { monthlyLimit: budget.monthlyLimit } : null,
    promises: toRows(value.promises, ({ date, limit }, id, createdAt) =>
      isDate(date) && isAmount(limit) ? { id, date, limit, createdAt } : null,
    ),
    targets: toRows(
      // Older versions kept a single `target`.
      value.targets ?? [isRecord(value.target) && { ...value.target, id: 'target-legacy' }],
      ({ label, amount, targetDate }, id, createdAt) =>
        isAmount(amount) && isDate(targetDate)
          ? { id, label: typeof label === 'string' ? label : 'My target', amount, targetDate, createdAt }
          : null,
    ),
  };
}

/** The entries and plans in a file from "Download my data", or null if it has none. */
export function readCopy(text: string): FinanceData | null {
  try {
    const copy = normalizeFinanceData(JSON.parse(text));
    return hasFinanceData(copy) ? copy : null;
  } catch {
    return null;
  }
}

export function loadFinanceData(userId: string): FinanceData {
  return normalizeFinanceData(read<unknown>(`${DATA_PREFIX}${userId}`, null));
}

export function saveFinanceData(userId: string, data: FinanceData): boolean {
  return write(`${DATA_PREFIX}${userId}`, data);
}

export function clearFinanceData(userId: string): void {
  remove(`${DATA_PREFIX}${userId}`);
}

/**
 * The cloud copy that this browser's changes to a Google account were made on, or null
 * when the cloud has every change.
 */
export function loadUnsyncedBase(userId: string): FinanceData | null {
  const base = read<unknown>(`${UNSYNCED_PREFIX}${userId}`, null);
  return base === null ? null : normalizeFinanceData(base);
}

export function saveUnsyncedBase(userId: string, base: FinanceData | null): void {
  const key = `${UNSYNCED_PREFIX}${userId}`;
  // With no room for the copy, still record that there are changes. It then reads as empty,
  // so both sides are kept.
  if (!write(key, base)) write(key, true);
}

/** Ids of the badges this account was already told about here, or null before the first time. */
export function loadSeenBadges(userId: string): string[] | null {
  const seen = read<unknown>(`${BADGES_PREFIX}${userId}`, null);
  return Array.isArray(seen) ? seen : null;
}

export function saveSeenBadges(userId: string, ids: string[]): boolean {
  return write(`${BADGES_PREFIX}${userId}`, ids);
}

/** Remove everything saved in this browser for a deleted account, except its entry in the user list. */
export function clearAccountData(userId: string): void {
  clearFinanceData(userId);
  remove(`${UNSYNCED_PREFIX}${userId}`);
  remove(`${BADGES_PREFIX}${userId}`);
  saveAttempts(userId, null);
  const pending = read<{ ownerId?: string } | null>(PENDING_GOOGLE_IMPORT_KEY, null);
  // One without an owner is left from a Google sign-in that was never finished.
  if (pending && (!pending.ownerId || pending.ownerId === userId)) clearPendingGoogleImport();
}

/**
 * Remove the entries of signed-out Google accounts, so the next person who uses this browser
 * does not find them. Those with changes that the cloud does not have are kept.
 */
export function clearGoogleCopies(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(UNSYNCED_PREFIX) && localStorage.getItem(key) === 'null') {
        clearAccountData(key.slice(UNSYNCED_PREFIX.length));
      }
    }
  } catch {
    /* Storage is blocked, so there is nothing to remove. */
  }
}

/** Hold a local ledger during Google sign-in until it can sync. */
export function savePendingGoogleImport(data: FinanceData): boolean {
  return write(PENDING_GOOGLE_IMPORT_KEY, data);
}

/**
 * The held ledger, if it belongs to this Google account. The account is not known
 * when the ledger is saved, so the first one to load it becomes its owner.
 */
export function loadPendingGoogleImport(userId: string): FinanceData | null {
  const pending = read<unknown>(PENDING_GOOGLE_IMPORT_KEY, null);
  if (!isRecord(pending) || (pending.ownerId && pending.ownerId !== userId)) return null;
  if (!pending.ownerId) write(PENDING_GOOGLE_IMPORT_KEY, { ...pending, ownerId: userId });
  return normalizeFinanceData(pending);
}

/** Drop a held ledger that no account has claimed, such as one from an abandoned sign-in. */
export function clearUnclaimedGoogleImport(): void {
  const pending = read<{ ownerId?: string } | null>(PENDING_GOOGLE_IMPORT_KEY, null);
  if (pending && !pending.ownerId) clearPendingGoogleImport();
}

export function clearPendingGoogleImport(): void {
  remove(PENDING_GOOGLE_IMPORT_KEY);
}
