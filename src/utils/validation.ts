import { categoriesForType } from '../types';
import type { FieldErrors, TransactionCategory, TransactionDraft } from '../types';
import { currencySymbol, parseISODate } from './format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export function validateSignUp(input: SignUpInput): FieldErrors<SignUpInput> {
  const errors: FieldErrors<SignUpInput> = {};
  if (!input.name.trim()) {
    errors.name = 'Please enter your name.';
  }
  if (!input.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (input.password.length < 6) {
    errors.password = 'Use at least 6 characters.';
  }
  return errors;
}

export interface SignInInput {
  email: string;
  password: string;
}

export function validateSignIn(input: SignInInput): FieldErrors<SignInInput> {
  const errors: FieldErrors<SignInInput> = {};
  if (!input.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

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
    }
  }
  return errors;
}
