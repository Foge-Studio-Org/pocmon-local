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
import { clearFinanceData } from '../utils/storage';
import { notify } from './useSystemNotifications';
import { formatDate, formatINR } from '../utils/format';
import {
  clearPendingGoogleImport,
  loadFinanceData,
  loadPendingGoogleImport,
  saveFinanceData,
} from '../utils/storage';
import {
  hasFinanceData,
  loadCloudFinanceData,
  mergeFinanceData,
  saveCloudFinanceData,
} from '../utils/firebase';

/** Form payload for creating/updating a savings target. */
export interface TargetDraft {
  label: string;
  amount: number;
  targetDate: string;
}

export interface UseFinanceData {
  loading: boolean;
  syncStatus: 'local' | 'loading' | 'syncing' | 'synced' | 'conflict' | 'error';
  syncError: string | null;
  pendingImport: FinanceData | null;
  resolveSyncConflict: (choice: 'merge' | 'cloud') => Promise<void>;
  retrySync: () => void;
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
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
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
  const [syncStatus, setSyncStatus] = useState<UseFinanceData['syncStatus']>(
    user.authProvider === 'google' ? 'loading' : 'local',
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<FinanceData | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const dataRef = useRef(data);
  const pendingImportRef = useRef(pendingImport);
  const cloudWritableRef = useRef(false);
  const userIdRef = useRef(user.id);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const revisionRef = useRef(0);
  dataRef.current = data;
  pendingImportRef.current = pendingImport;
  userIdRef.current = user.id;

  useEffect(() => {
    let active = true;
    cloudWritableRef.current = false;
    setLoading(true);
    setSyncError(null);
    setPendingImport(null);
    const localData = loadFinanceData(user.id);
    if (user.authProvider !== 'google') {
      dataRef.current = localData;
      setData(localData);
      setSyncStatus('local');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setSyncStatus('loading');
    void (async () => {
      try {
        const [cloudData, localImport] = await Promise.all([
          loadCloudFinanceData(user.id),
          Promise.resolve(loadPendingGoogleImport()),
        ]);
        if (!active) return;
        const cloudHasData = cloudData !== null && hasFinanceData(cloudData);
        const localCandidate = localImport ??
          (retryCount > 0 && hasFinanceData(localData) ? localData : null);
        if (cloudHasData && localCandidate && hasFinanceData(localCandidate)) {
          dataRef.current = cloudData;
          setData(cloudData);
          setPendingImport(localCandidate);
          setSyncStatus('conflict');
        } else {
          const initialData = cloudHasData ? cloudData : localCandidate ?? localData;
          dataRef.current = initialData;
          setData(initialData);
          setSyncStatus('synced');
          cloudWritableRef.current = true;
          saveFinanceData(user.id, initialData);
          if (localImport) clearPendingGoogleImport();
          await saveCloudFinanceData(user.id, initialData);
        }
      } catch (error) {
        if (!active) return;
        dataRef.current = localData;
        setData(localData);
        setSyncStatus('error');
        setSyncError(
          `Cloud sync could not be loaded. Your local data is still available. ${
            error instanceof Error ? error.message : 'Unknown error.'
          }`,
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user.id, user.authProvider, retryCount]);

  const persistCloud = useCallback(
    (next: FinanceData) => {
      if (user.authProvider !== 'google' || !cloudWritableRef.current) return;
      const revision = ++revisionRef.current;
      setSyncStatus('syncing');
      setSyncError(null);
      saveQueueRef.current = saveQueueRef.current
        .catch(() => undefined)
        .then(() => saveCloudFinanceData(user.id, next))
        .then(() => {
          if (userIdRef.current === user.id && revision === revisionRef.current) {
            setSyncStatus('synced');
          }
        })
        .catch((error: unknown) => {
          if (userIdRef.current === user.id && revision === revisionRef.current) {
            setSyncStatus('error');
            setSyncError(
              `Cloud sync failed. Your changes are saved on this device. ${
                error instanceof Error ? error.message : 'Unknown error.'
              }`,
            );
          }
        });
    },
    [user.id, user.authProvider],
  );

  // Update local state first, then serialize cloud writes to preserve ordering.
  const commit = useCallback(
    (next: FinanceData) => {
      dataRef.current = next;
      setData(next);
      saveFinanceData(user.id, next);
      persistCloud(next);
    },
    [persistCloud, user.id],
  );

  const resolveSyncConflict = useCallback(
    async (choice: 'merge' | 'cloud') => {
      const localImport = pendingImportRef.current;
      const resolved = choice === 'merge' && localImport
        ? mergeFinanceData(dataRef.current, localImport)
        : dataRef.current;
      dataRef.current = resolved;
      setData(resolved);
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        saveFinanceData(user.id, resolved);
        await saveCloudFinanceData(user.id, resolved);
        clearPendingGoogleImport();
        cloudWritableRef.current = true;
        setPendingImport(null);
        setSyncStatus('synced');
      } catch (error) {
        setSyncStatus('error');
        setSyncError(
          `Could not finish the data import. The local copy is preserved. ${
            error instanceof Error ? error.message : 'Unknown error.'
          }`,
        );
        setPendingImport(localImport);
      }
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
    if (user.authProvider === 'google') {
      commit(EMPTY);
      return;
    }
    dataRef.current = EMPTY;
    setData(EMPTY);
    clearFinanceData(user.id);
  }, [commit, user.authProvider, user.id]);

  const loadSample = useCallback(async () => {
    commit(buildDemoFinanceData());
  }, [commit]);

  const retrySync = useCallback(() => {
    if (user.authProvider !== 'google') return;
    if (cloudWritableRef.current) {
      persistCloud(dataRef.current);
    } else {
      setRetryCount((count) => count + 1);
    }
  }, [persistCloud, user.authProvider]);

  return {
    loading,
    syncStatus,
    syncError,
    pendingImport,
    resolveSyncConflict,
    retrySync,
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
