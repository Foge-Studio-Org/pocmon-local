import { categoriesForType } from '../types';
import type { FieldErrors, TransactionCategory, TransactionDraft } from '../types';
import { ageFromISO, currencySymbol, parseISODate } from './format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/** The first problem from the top of the sign-up form, or null. */
export function signUpProblem({ name, email, password }: { name: string; email: string; password: string }): string | null {
  if (!name.trim()) return 'Enter your name.';
  if (!isValidEmail(email)) return 'Enter a valid email address.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  return null;
}

/** The Terms and Privacy Policy set the same age. */
const MIN_AGE = 13;

/** Why a date of birth cannot be saved, or null. */
export function birthDateProblem(iso: string): string | null {
  const age = ageFromISO(iso);
  if (age === null || age > 120) return 'Enter a valid date of birth.';
  return age < MIN_AGE ? `You must be ${MIN_AGE} or older to use Pocmon. Check the date of birth.` : null;
}

export function isTooYoung(iso: string): boolean {
  const age = ageFromISO(iso);
  return age !== null && age < MIN_AGE;
}

/** Larger amounts would overflow the totals or lose their last digits. */
const MAX_AMOUNT = 1_000_000_000_000;
const TOO_LARGE = 'That amount is too large.';

function isCategoryValidForType(value: string, type: TransactionDraft['type']): value is TransactionCategory {
  if (type !== 'in' && type !== 'out') return false;
  return (categoriesForType(type) as readonly string[]).includes(value);
}

export function validateTransaction(draft: TransactionDraft): FieldErrors<TransactionDraft> {
  const errors: FieldErrors<TransactionDraft> = {};

  if (!draft.date.trim()) {
    errors.date = 'Pick a date.';
  } else if (!parseISODate(draft.date)) {
    errors.date = 'That date is not valid.';
  } else if (draft.date < '2000') {
    // The streak counts every day since the first expense, so a mistyped year would slow the app.
    errors.date = 'Use a date from 2000 onwards.';
  }

  if (draft.type !== 'in' && draft.type !== 'out') {
    errors.type = 'Choose money in or out.';
  }

  if (!draft.category.trim()) {
    errors.category = 'Choose a category.';
  } else if (!isCategoryValidForType(draft.category, draft.type)) {
    errors.category = 'Choose a valid category.';
  }

  const raw = draft.amount.trim();
  if (!raw) {
    errors.amount = 'Enter an amount.';
  } else {
    const amount = Number(raw);
    if (Number.isNaN(amount) || !Number.isFinite(amount)) {
      errors.amount = 'Amount must be a number.';
    } else if (amount <= 0) {
      errors.amount = `Amount must be greater than ${currencySymbol()}0.`;
    } else if (amount > MAX_AMOUNT) {
      errors.amount = TOO_LARGE;
    }
  }

  return errors;
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}

export interface GoalInput {
  targetAmount: string;
  targetDate: string;
}

export function validateGoal(input: GoalInput): FieldErrors<GoalInput> {
  const errors: FieldErrors<GoalInput> = {};
  const raw = input.targetAmount.trim();
  if (!raw) {
    errors.targetAmount = 'Enter a target amount.';
  } else {
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount <= 0) {
      errors.targetAmount = `Target must be greater than ${currencySymbol()}0.`;
    } else if (amount > MAX_AMOUNT) {
      errors.targetAmount = TOO_LARGE;
    }
  }
  if (!input.targetDate.trim()) {
    errors.targetDate = 'Pick a target date.';
  } else if (!parseISODate(input.targetDate)) {
    errors.targetDate = 'That date is not valid.';
  }
  return errors;
}

export interface PromiseInput {
  limit: string;
}

export function validatePromise(input: PromiseInput): FieldErrors<PromiseInput> {
  const errors: FieldErrors<PromiseInput> = {};
  const raw = input.limit.trim();
  if (!raw) {
    errors.limit = 'Enter a spending limit.';
  } else {
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount < 0) {
      errors.limit = `Limit must be ${currencySymbol()}0 or more.`;
    } else if (amount > MAX_AMOUNT) {
      errors.limit = TOO_LARGE;
    }
  }
  return errors;
}

export interface BudgetInput {
  monthlyLimit: string;
}

export function validateBudget(input: BudgetInput): FieldErrors<BudgetInput> {
  const errors: FieldErrors<BudgetInput> = {};
  const raw = input.monthlyLimit.trim();
  if (!raw) {
    errors.monthlyLimit = 'Enter a monthly limit.';
  } else {
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount <= 0) {
      errors.monthlyLimit = `Limit must be greater than ${currencySymbol()}0.`;
    } else if (amount > MAX_AMOUNT) {
      errors.monthlyLimit = TOO_LARGE;
    }
  }
  return errors;
}
