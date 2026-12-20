import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BudgetSettings,
  FinanceData,
  PlanPromise,
  SavingsGoal,
  SavingsTarget,
  Transaction,
  TransactionDraft,
  UserAccount,
} from '../types';
import { createId } from '../utils/id';
import { buildDemoFinanceData } from '../data/demo';
import { loadFinanceData, saveFinanceData, clearFinanceData } from '../utils/storage';
import { notify } from './useSystemNotifications';
import { formatDate, formatINR } from '../utils/format';

/** Form payload for creating/updating a savings target. */
export interface TargetDraft {
  label: string;
  amount: number;
  targetDate: string;
}

export interface UseFinanceData {
  loading: boolean;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budget: BudgetSettings | null;
  addTransaction: (draft: TransactionDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  restoreTransaction: (transaction: Transaction) => void;
  setGoal: (goal: SavingsGoal) => void;
  setBudget: (budget: BudgetSettings) => void;
  targets: SavingsTarget[];
  addTarget: (input: TargetDraft) => void;
  updateTarget: (id: string, input: TargetDraft) => void;
  removeTarget: (id: string) => void;
  promises: PlanPromise[];
  savePromise: (date: string, limit: number) => void;
  deletePromise: (id: string) => void;
  reset: () => Promise<void>;
  loadSample: () => Promise<void>;
}

const EMPTY: FinanceData = { transactions: [], goal: null, budget: null, promises: [], targets: [] };

function draftToTransaction(draft: TransactionDraft, base?: Transaction): Transaction {
  return {
    id: base?.id ?? createId('txn'),
    date: draft.date,
    type: draft.type,
    category: draft.category,
    amount: Number(draft.amount),
    note: draft.note.trim() ? draft.note.trim() : undefined,
    createdAt: base?.createdAt ?? Date.now(),
  };
}

/**
 * Owns all persisted finance state for one user, backed by the browser's
 * localStorage. Every mutation updates local state and writes through to
 * storage so data survives reloads. Must be mounted per-user.
 */
export function useFinanceData(user: UserAccount): UseFinanceData {
  const [data, setData] = useState<FinanceData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    setData(loadFinanceData(user.id));
    setLoading(false);
  }, [user.id]);

  // Update local state and persist the whole dataset for this user.
  const commit = useCallback(
    (next: FinanceData) => {
      dataRef.current = next;
      setData(next);
      saveFinanceData(user.id, next);
    },
    [user.id],
  );

  const addTransaction = useCallback(
    (draft: TransactionDraft) => {
      const t = draftToTransaction(draft);
      commit({ ...dataRef.current, transactions: [t, ...dataRef.current.transactions] });
      if (draft.type === 'out') {
        notify('Money spent', `You spent ${formatINR(t.amount)} on ${draft.category}.`, `txn-${t.id}`);
      } else {
        notify('Money received', `You received ${formatINR(t.amount)} (${draft.category}).`, `txn-${t.id}`);
      }
    },
    [commit],
  );

  const updateTransaction = useCallback(
    (id: string, draft: TransactionDraft) => {
      const base = dataRef.current.transactions.find((t) => t.id === id);
      const t = draftToTransaction(draft, base);
      commit({
        ...dataRef.current,
        transactions: dataRef.current.transactions.map((x) => (x.id === id ? t : x)),
      });
    },
    [commit],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      commit({ ...dataRef.current, transactions: dataRef.current.transactions.filter((t) => t.id !== id) });
    },
    [commit],
  );

  const restoreTransaction = useCallback(
    (transaction: Transaction) => {
      if (dataRef.current.transactions.some((t) => t.id === transaction.id)) return;
      commit({ ...dataRef.current, transactions: [transaction, ...dataRef.current.transactions] });
    },
    [commit],
  );

  const setGoal = useCallback(
    (goal: SavingsGoal) => {
      commit({ ...dataRef.current, goal });
    },
    [commit],
  );

  const setBudget = useCallback(
    (budget: BudgetSettings) => {
      commit({ ...dataRef.current, budget });
    },
    [commit],
  );

  const addTarget = useCallback(
    (input: TargetDraft) => {
      const target: SavingsTarget = {
        id: createId('target'),
        label: input.label.trim() || 'My target',
        amount: input.amount,
        targetDate: input.targetDate,
        createdAt: Date.now(),
      };
      commit({ ...dataRef.current, targets: [...dataRef.current.targets, target] });
      notify(
        'New savings target',
        `${target.label} — ${formatINR(target.amount)} by ${formatDate(target.targetDate)}.`,
        `target-${target.id}`,
      );
    },
    [commit],
  );

  const updateTarget = useCallback(
    (id: string, input: TargetDraft) => {
      const base = dataRef.current.targets.find((t) => t.id === id);
      if (!base) return;
      const target: SavingsTarget = {
        ...base,
        label: input.label.trim() || 'My target',
        amount: input.amount,
        targetDate: input.targetDate,
      };
      commit({ ...dataRef.current, targets: dataRef.current.targets.map((t) => (t.id === id ? target : t)) });
    },
    [commit],
  );

  const removeTarget = useCallback(
    (id: string) => {
      commit({ ...dataRef.current, targets: dataRef.current.targets.filter((t) => t.id !== id) });
    },
    [commit],
  );

  // Upsert a keep-up promise by date (one promise per day).
  const savePromise = useCallback(
    (date: string, limit: number) => {
      const existing = dataRef.current.promises.find((p) => p.date === date);
      const promise: PlanPromise = existing
        ? { ...existing, limit }
        : { id: createId('promise'), date, limit, createdAt: Date.now() };
      const promises = existing
        ? dataRef.current.promises.map((p) => (p.date === date ? promise : p))
        : [...dataRef.current.promises, promise];
      commit({ ...dataRef.current, promises });
    },
    [commit],
  );

  const deletePromise = useCallback(
    (id: string) => {
      commit({ ...dataRef.current, promises: dataRef.current.promises.filter((p) => p.id !== id) });
    },
    [commit],
  );

  const reset = useCallback(async () => {
    dataRef.current = EMPTY;
    setData(EMPTY);
    clearFinanceData(user.id);
  }, [user.id]);

  const loadSample = useCallback(async () => {
    commit(buildDemoFinanceData());
  }, [commit]);

  return {
    loading,
    transactions: data.transactions,
    goal: data.goal,
    budget: data.budget,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
    setGoal,
    setBudget,
    targets: data.targets,
    addTarget,
    updateTarget,
    removeTarget,
    promises: data.promises,
    savePromise,
    deletePromise,
    reset,
    loadSample,
  };
}
