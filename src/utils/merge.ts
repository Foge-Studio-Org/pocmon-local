import type { FinanceData } from '../types';

export const EMPTY_DATA: FinanceData = {
  transactions: [],
  goal: null,
  budget: null,
  promises: [],
  targets: [],
};

export function hasFinanceData(data: FinanceData): boolean {
  return (
    data.transactions.length > 0 ||
    data.goal !== null ||
    data.budget !== null ||
    data.promises.length > 0 ||
    data.targets.length > 0
  );
}

/** Compares as JSON. Values that differ only in key order count as different, which costs one extra save. */
export function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function applyRowChanges<T extends { id: string }>(base: T[], local: T[], cloud: T[]): T[] {
  const before = new Map(base.map((row) => [row.id, row]));
  const kept = new Set(local.map((row) => row.id));
  const result = new Map(cloud.map((row) => [row.id, row]));
  for (const row of local) if (!same(row, before.get(row.id))) result.set(row.id, row);
  for (const id of before.keys()) if (!kept.has(id)) result.delete(id);
  return [...result.values()];
}

/** Repeat on `cloud` what was added, edited and deleted between `base` and `local`. */
export function applyChanges(base: FinanceData, local: FinanceData, cloud: FinanceData): FinanceData {
  if (same(base, cloud)) return local;
  return {
    transactions: applyRowChanges(base.transactions, local.transactions, cloud.transactions),
    goal: same(base.goal, local.goal) ? cloud.goal : local.goal,
    budget: same(base.budget, local.budget) ? cloud.budget : local.budget,
    promises: applyRowChanges(base.promises, local.promises, cloud.promises),
    targets: applyRowChanges(base.targets, local.targets, cloud.targets),
  };
}

/** Add what `now` does not have from a downloaded copy. Nothing in `now` changes. */
export function addMissing(now: FinanceData, copy: FinanceData): FinanceData {
  const add = <T extends { id: string }>(rows: T[], more: T[]): T[] => {
    const ids = new Set(rows.map((row) => row.id));
    return [...rows, ...more.filter((row) => !ids.has(row.id))];
  };
  return {
    transactions: add(now.transactions, copy.transactions),
    goal: now.goal ?? copy.goal,
    budget: now.budget ?? copy.budget,
    promises: add(now.promises, copy.promises),
    targets: add(now.targets, copy.targets),
  };
}

/** Add the entries of an email account to those of a Google account. */
export function mergeFinanceData(cloud: FinanceData, local: FinanceData): FinanceData {
  const mergeById = <T extends { id: string }>(cloudRows: T[], localRows: T[]): T[] => {
    const rows = new Map(localRows.map((row) => [row.id, row]));
    for (const row of cloudRows) rows.set(row.id, row);
    return [...rows.values()];
  };
  return {
    transactions: mergeById(cloud.transactions, local.transactions),
    goal: local.goal ?? cloud.goal,
    budget: local.budget ?? cloud.budget,
    promises: mergeById(cloud.promises, local.promises),
    targets: mergeById(cloud.targets, local.targets),
  };
}
