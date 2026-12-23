import type { FinanceData, SavingsTarget, UserAccount } from '../types';

const USERS_KEY = 'moneywise.users';
const SESSION_KEY = 'moneywise.session';
const DATA_PREFIX = 'moneywise.data.';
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

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — fail quietly; UI still works in-memory.
  }
}

export function loadUsers(): UserAccount[] {
  const users = read<UserAccount[]>(USERS_KEY, []);
  return Array.isArray(users) ? users : [];
}

export function saveUsers(users: UserAccount[]): void {
  write(USERS_KEY, users);
}

export function loadSession(): string | null {
  return read<string | null>(SESSION_KEY, null);
}

export function saveSession(userId: string | null): void {
  if (userId === null) {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    return;
  }
  write(SESSION_KEY, userId);
}

const EMPTY_DATA: FinanceData = {
  transactions: [],
  goal: null,
  budget: null,
  promises: [],
  targets: [],
};

/** Shape of finance data as it may exist in storage, including the legacy
 *  single-`target` field from before multi-target support. */
type StoredFinanceData = Partial<FinanceData> & { target?: SavingsTarget | null };

/** Normalise one legacy single target into the multi-target array shape. */
function migrateTargets(data: StoredFinanceData): SavingsTarget[] {
  if (Array.isArray(data.targets)) {
    return data.targets.map((t, i) => ({
      id: t.id ?? `target-${i}`,
      label: t.label,
      amount: t.amount,
      targetDate: t.targetDate,
      createdAt: t.createdAt ?? Date.now() + i,
    }));
  }
  const legacy = data.target;
  if (legacy) {
    return [
      {
        id: 'target-legacy',
        label: legacy.label,
        amount: legacy.amount,
        targetDate: legacy.targetDate,
        createdAt: Date.now(),
      },
    ];
  }
  return [];
}

export function loadFinanceData(userId: string): FinanceData {
  const data = read<StoredFinanceData>(`${DATA_PREFIX}${userId}`, EMPTY_DATA);
  return normalizeFinanceData(data);
}

export function normalizeFinanceData(value: unknown): FinanceData {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...EMPTY_DATA };
  }
  const data = value as StoredFinanceData;
  return {
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
    goal: data.goal ?? null,
    budget: data.budget ?? null,
    promises: Array.isArray(data.promises) ? data.promises : [],
    targets: migrateTargets(data),
  };
}

export function saveFinanceData(userId: string, data: FinanceData): void {
  write(`${DATA_PREFIX}${userId}`, data);
}

export function clearFinanceData(userId: string): void {
  try {
    localStorage.removeItem(`${DATA_PREFIX}${userId}`);
  } catch {
    /* ignore */
  }
}

export function financeDataExists(userId: string): boolean {
  try {
    return localStorage.getItem(`${DATA_PREFIX}${userId}`) !== null;
  } catch {
    return false;
  }
}

/** Hold a local ledger during Google sign-in until it can sync. */
export function savePendingGoogleImport(data: FinanceData): void {
  localStorage.setItem(PENDING_GOOGLE_IMPORT_KEY, JSON.stringify(data));
}

export function loadPendingGoogleImport(): FinanceData | null {
  const raw = localStorage.getItem(PENDING_GOOGLE_IMPORT_KEY);
  if (raw === null) return null;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('The pending local finance data is invalid.');
  }
  return normalizeFinanceData(parsed);
}

export function clearPendingGoogleImport(): void {
  localStorage.removeItem(PENDING_GOOGLE_IMPORT_KEY);
}
