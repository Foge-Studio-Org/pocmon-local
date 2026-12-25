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
import { OPENING_ID } from '../utils/badges';
import { createId } from '../utils/id';
import { buildDemoFinanceData } from '../data/demo';
import { notify } from './useSystemNotifications';
import { HERE } from '../utils/native';
import { EMPTY_DATA, addMissing, applyChanges, hasFinanceData, mergeFinanceData, same } from '../utils/merge';
import {
  clearAccountData,
  clearPendingGoogleImport,
  loadFinanceData,
  loadPendingGoogleImport,
  loadUnsyncedBase,
  saveFinanceData,
  saveUnsyncedBase,
  watchFinanceData,
} from '../utils/storage';
import { AccountDeletedError, syncCloudFinanceData } from '../utils/firebase';

/** Form payload for creating/updating a savings target. */
export interface TargetDraft {
  label: string;
  amount: number;
  targetDate: string;
}

export interface UseFinanceData {
  loading: boolean;
  /** What to tell the user when their latest change is not saved everywhere it should be. */
  saveProblem: string | null;
  retrySave: () => Promise<void>;
  /** Give changes that are still uploading a few seconds to finish. */
  finishSaving: () => Promise<void>;
  pendingImport: FinanceData | null;
  resolveSyncConflict: (choice: 'merge' | 'cloud') => void;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budget: BudgetSettings | null;
  addTransaction: (draft: TransactionDraft) => void;
  /** Record the money someone already has when they join. It does not count towards badges. */
  addOpeningMoney: (draft: TransactionDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  restoreTransaction: (transaction: Transaction) => void;
  setGoal: (goal: SavingsGoal) => void;
  /** null removes the budget. */
  setBudget: (budget: BudgetSettings | null) => void;
  targets: SavingsTarget[];
  addTarget: (input: TargetDraft) => void;
  updateTarget: (id: string, input: TargetDraft) => void;
  removeTarget: (id: string) => void;
  restoreTarget: (target: SavingsTarget) => void;
  promises: PlanPromise[];
  savePromise: (date: string, limit: number) => void;
  deletePromise: (id: string) => void;
  reset: () => void;
  loadSample: () => void;
  /** Add what is missing here from a downloaded copy. Returns whether there was anything to add. */
  restoreCopy: (copy: FinanceData) => boolean;
}

function draftToTransaction(draft: TransactionDraft, base?: Transaction): Transaction {
  return {
    id: base?.id ?? createId('txn'),
    date: draft.date,
    type: draft.type,
    category: draft.category,
    amount: Number(draft.amount),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    createdAt: base?.createdAt ?? Date.now(),
  };
}

/**
 * Owns one user's entries and plans. Every change is saved in this browser and, for a
 * Google account, uploaded. Must be mounted per user.
 */
export function useFinanceData(user: UserAccount): UseFinanceData {
  const isGoogle = user.authProvider === 'google';
  const [data, setData] = useState<FinanceData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [notStored, setNotStored] = useState(false);
  const [notUploaded, setNotUploaded] = useState(false);
  const [pendingImport, setPendingImport] = useState<FinanceData | null>(null);
  const dataRef = useRef(data);
  // The newest cloud copy seen here. Whatever differs from it in `dataRef` is not uploaded yet.
  const cloudRef = useRef<FinanceData>(EMPTY_DATA);
  const mountedRef = useRef(false);
  const queueRef = useRef<Promise<boolean>>(Promise.resolve(true));

  const show = useCallback((next: FinanceData): void => {
    dataRef.current = next;
    setData(next);
  }, []);

  /** Show `next` and save it in this browser. Returns whether the browser kept it. */
  const store = useCallback(
    (next: FinanceData): boolean => {
      show(next);
      const stored = saveFinanceData(user.id, next);
      // Only after the entries: a newer cloud copy beside older entries would look like deletions.
      if (isGoogle && stored) saveUnsyncedBase(user.id, same(next, cloudRef.current) ? null : cloudRef.current);
      setNotStored(!stored);
      return stored;
    },
    [isGoogle, show, user.id],
  );

  /**
   * Upload the changes made here on top of the newest cloud copy, one upload at a time.
   * Returns whether it worked.
   */
  const sync = useCallback((): Promise<boolean> => {
    queueRef.current = queueRef.current.then(async () => {
      if (!mountedRef.current) return false;
      const local = dataRef.current;
      const base = cloudRef.current;
      try {
        const saved = await syncCloudFinanceData(user.id, (cloud) =>
          cloud ? applyChanges(base, local, cloud) : local,
        );
        if (!mountedRef.current) return false;
        cloudRef.current = saved;
        // Keep what was changed during the upload. That change has its own upload in the queue.
        store(applyChanges(local, dataRef.current, saved));
        setNotUploaded(false);
        return true;
      } catch (error) {
        // The cloud had entries and now has none, so the account was deleted on another device.
        if (error instanceof AccountDeletedError && hasFinanceData(base)) clearAccountData(user.id);
        else if (mountedRef.current) setNotUploaded(true);
        return false;
      }
    });
    return queueRef.current;
  }, [store, user.id]);

  /** Apply one change made by the user. Returns whether the browser kept it. */
  const commit = useCallback(
    (next: FinanceData): boolean => {
      const stored = store(next);
      if (isGoogle) void sync();
      return stored;
    },
    [isGoogle, store, sync],
  );

  const retrySave = useCallback(async (): Promise<void> => {
    store(dataRef.current);
    // Wait for the cloud copy, so an import never replaces or joins entries unasked.
    if (!isGoogle || !(await sync())) return;
    const held = loadPendingGoogleImport(user.id);
    if (!held || !hasFinanceData(held)) return;
    if (hasFinanceData(dataRef.current)) setPendingImport(held);
    else if (commit(held)) clearPendingGoogleImport();
  }, [commit, isGoogle, store, sync, user.id]);

  useEffect(() => {
    let active = true;
    mountedRef.current = true;
    const readStored = (): void => {
      const stored = loadFinanceData(user.id);
      cloudRef.current = loadUnsyncedBase(user.id) ?? stored;
      show(stored);
    };
    readStored();
    const stopWatching = watchFinanceData(user.id, readStored);
    const onOnline = (): void => void retrySave();
    if (isGoogle) {
      if (hasFinanceData(dataRef.current)) setLoading(false);
      void retrySave().then(() => active && setLoading(false));
      window.addEventListener('online', onOnline);
    } else {
      setLoading(false);
    }
    return () => {
      active = false;
      mountedRef.current = false;
      stopWatching();
      window.removeEventListener('online', onOnline);
    };
  }, [isGoogle, retrySave, show, user.id]);

  const resolveSyncConflict = useCallback(
    (choice: 'merge' | 'cloud'): void => {
      if (!pendingImport) return;
      if (choice === 'cloud' || commit(mergeFinanceData(dataRef.current, pendingImport))) {
        clearPendingGoogleImport();
      }
      setPendingImport(null);
    },
    [commit, pendingImport],
  );

  const addTransaction = useCallback(
    (draft: TransactionDraft) => {
      const t = draftToTransaction(draft);
      commit({ ...dataRef.current, transactions: [t, ...dataRef.current.transactions] });
      notify(draft.type === 'out' ? 'Money spent' : 'Money received', 'Your entry was saved.', `txn-${t.id}`);
    },
    [commit],
  );

  const addOpeningMoney = useCallback(
    (draft: TransactionDraft) => {
      const t = { ...draftToTransaction(draft), id: createId(OPENING_ID) };
      commit({ ...dataRef.current, transactions: [t, ...dataRef.current.transactions] });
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
    (budget: BudgetSettings | null) => {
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
      notify('New savings target', 'Your target was saved.', `target-${target.id}`);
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

  const restoreTarget = useCallback(
    (target: SavingsTarget) => {
      if (dataRef.current.targets.some((t) => t.id === target.id)) return;
      commit({ ...dataRef.current, targets: [...dataRef.current.targets, target] });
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

  const reset = useCallback(() => {
    commit(EMPTY_DATA);
  }, [commit]);

  const loadSample = useCallback(() => {
    commit(buildDemoFinanceData());
  }, [commit]);

  const restoreCopy = useCallback(
    (copy: FinanceData): boolean => {
      const next = addMissing(dataRef.current, copy);
      if (same(next, dataRef.current)) return false;
      commit(next);
      return true;
    },
    [commit],
  );

  const finishSaving = useCallback(async (): Promise<void> => {
    if (!isGoogle || same(dataRef.current, cloudRef.current)) return;
    await Promise.race([sync(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  }, [isGoogle, sync]);

  let saveProblem: string | null = null;
  if (notUploaded) {
    saveProblem = notStored
      ? `Pocmon could not save your latest changes in your Google account or in this ${HERE}. Keep this page open and try again.`
      : `Pocmon could not sync with your Google account. Your newest entries may be missing here, and changes are saved only in this ${HERE} for now.`;
  } else if (notStored && !isGoogle) {
    saveProblem =
      `This ${HERE} did not save your latest changes, because its storage is full or blocked. Download your data from Profile before you close this page.`;
  }

  return {
    loading,
    saveProblem,
    retrySave,
    finishSaving,
    pendingImport,
    resolveSyncConflict,
    transactions: data.transactions,
    goal: data.goal,
    budget: data.budget,
    addTransaction,
    addOpeningMoney,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
    setGoal,
    setBudget,
    targets: data.targets,
    addTarget,
    updateTarget,
    removeTarget,
    restoreTarget,
    promises: data.promises,
    savePromise,
    deletePromise,
    reset,
    loadSample,
    restoreCopy,
  };
}
