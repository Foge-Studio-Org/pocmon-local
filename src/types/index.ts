// ──────────────────────────────────────────────────────────────────────────
// Pocmon: core domain types
// All entities are strictly typed. No `any` is used anywhere in the codebase.
// ──────────────────────────────────────────────────────────────────────────

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  /** Salted PBKDF2 hash, see utils/hash.ts. Google accounts have none. */
  passwordHash?: string;
  /** Optional country (collected at sign-up). */
  country?: string;
  /** Optional date of birth, ISO YYYY-MM-DD (added in Profile). */
  dob?: string;
  /** Optional phone number (added in Profile). */
  phone?: string;
  /** Day the account was made, ISO YYYY-MM-DD. Older email accounts have none. */
  joined?: string;
  /** Local account or Google-authenticated Firebase account. */
  authProvider?: 'local' | 'google';
  isDemo: boolean;
  /** False until the user has finished the welcome for new accounts. */
  onboarded: boolean;
}

export type TransactionType = 'in' | 'out';

/** Categories available for "Money received" (type 'in'). */
export type IncomeCategory = 'Pocket Money' | 'Part Time Work' | 'Other';

/** Categories available for "Money spent" (type 'out'). */
export type ExpenseCategory = 'Food' | 'Travel' | 'Stationery' | 'Entertainment' | 'Other';

export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const INCOME_CATEGORIES: readonly IncomeCategory[] = [
  'Pocket Money',
  'Part Time Work',
  'Other',
] as const;

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Food',
  'Travel',
  'Stationery',
  'Entertainment',
  'Other',
] as const;

/** All distinct categories (income ∪ expense). Used for palette + filters. */
export const TRANSACTION_CATEGORIES: readonly TransactionCategory[] = [
  'Pocket Money',
  'Part Time Work',
  'Food',
  'Travel',
  'Stationery',
  'Entertainment',
  'Other',
] as const;

/** The category list valid for a given transaction type. */
export function categoriesForType(type: TransactionType): readonly TransactionCategory[] {
  return type === 'in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export interface Transaction {
  id: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  /** Strictly positive amount in INR (₹) */
  amount: number;
  note?: string;
  /** Unix epoch ms — deterministic newest-first secondary sort key */
  createdAt: number;
}

export interface SavingsGoal {
  targetAmount: number;
  /** ISO date, YYYY-MM-DD */
  targetDate: string;
}

/**
 * A named savings target for a specific thing (e.g. "Headphones"). Unlike the
 * general savings goal, it carries a label so the daily-savings planner can
 * talk about what the student is saving for. The planner supports several of
 * these at once; each has an id so they can be edited/removed individually.
 */
export interface SavingsTarget {
  id: string;
  /** What the money is for, e.g. "Headphones". */
  label: string;
  amount: number;
  /** ISO date, YYYY-MM-DD */
  targetDate: string;
  createdAt: number;
}

/**
 * A single target with its share of the current balance already worked out.
 * Savings are allocated across targets in due-date order (soonest first) so
 * the same rupee is never counted as "saved" toward two targets at once.
 */
export interface TargetPlan {
  target: SavingsTarget;
  /** Portion of the balance allocated to this target. */
  saved: number;
  /** Amount still to save for this target. */
  remaining: number;
  /** 0–100, clamped. */
  percent: number;
  reached: boolean;
  daysRemaining: number;
  overdue: boolean;
  /** ₹ per day needed to reach this target on time (0 when reached/overdue). */
  dailyNeeded: number;
}

export interface BudgetSettings {
  monthlyLimit: number;
}

/**
 * A "keep-up promise" the student makes for a future day: a planned maximum
 * spend. Once the day has passed it is scored kept (actual ≤ limit) or broken.
 */
export interface PlanPromise {
  id: string;
  /** ISO date, YYYY-MM-DD — the day the promise applies to. */
  date: string;
  /** Promised maximum spend for that day, in INR (₹). */
  limit: number;
  createdAt: number;
}

export type PromiseStatus = 'pending' | 'kept' | 'broken';

export interface PromiseResult {
  promise: PlanPromise;
  status: PromiseStatus;
  /** Actual "Money out" total logged on the promise date. */
  actualSpent: number;
}

/** Everything the app persists per user. */
export interface FinanceData {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budget: BudgetSettings | null;
  promises: PlanPromise[];
  /** Named "save-up-for-something" targets, each with its own daily plan. */
  targets: SavingsTarget[];
}

// ── Derived / computed types ───────────────────────────────────────────────

export interface CategoryBreakdownEntry {
  category: TransactionCategory;
  total: number;
  /** 0–100, share of total spending */
  percent: number;
}

export interface GoalProgress {
  configured: boolean;
  targetAmount: number;
  targetDate: string;
  currentBalance: number;
  /** 0–100, clamped */
  percent: number;
  remaining: number;
  reached: boolean;
  daysRemaining: number;
  /** Target date is in the past and goal not reached */
  overdue: boolean;
  /** ₹ per day needed to reach the goal on time (0 when reached/overdue) */
  dailyNeeded: number;
}

export type BudgetState = 'safe' | 'warning' | 'exceeded' | 'unset';

export interface BudgetStatus {
  configured: boolean;
  monthlyLimit: number;
  spentThisMonth: number;
  /** 0–100+, can exceed 100 when over budget */
  percent: number;
  remaining: number;
  state: BudgetState;
}

export interface FinanceStats {
  totalIn: number;
  totalOut: number;
  currentBalance: number;
  transactionCount: number;
  categoryBreakdown: CategoryBreakdownEntry[];
  topCategory: CategoryBreakdownEntry | null;
  goal: GoalProgress;
  budget: BudgetStatus;
  noSpendStreak: number;
  alerts: SmartAlert[];
  badges: Badge[];
  coachTips: CoachTip[];
  promiseResults: PromiseResult[];
}

export type AlertTone = 'info' | 'success' | 'warning' | 'urgent';

export interface SmartAlert {
  id: string;
  tone: AlertTone;
  icon: string;
  title: string;
  message: string;
}

export interface Badge {
  id: string;
  label: string;
  description: string;
  icon: string;
  unlocked: boolean;
  /** Progress toward unlocking, 0..1 (1 when unlocked). */
  progress: number;
}

export interface CoachTip {
  id: string;
  icon: string;
  title: string;
  message: string;
}

// ── Filters ─────────────────────────────────────────────────────────────────

export type CategoryFilter = TransactionCategory | 'All';
export type TypeFilter = TransactionType | 'all';

export interface TransactionFilters {
  category: CategoryFilter;
  type: TypeFilter;
  fromDate: string;
  toDate: string;
  search: string;
}

export const EMPTY_FILTERS: TransactionFilters = {
  category: 'All',
  type: 'all',
  fromDate: '',
  toDate: '',
  search: '',
};

// ── Form payloads ─────────────────────────────────────────────────────────

export interface TransactionDraft {
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: string;
  note: string;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;
