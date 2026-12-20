// Runs the money coach as real Python in the browser via Pyodide.
//
// Pyodide (CPython compiled to WebAssembly) is loaded lazily from a CDN the
// first time the coach runs — about a 6 MB one-time download — so the rest of
// the app stays lightweight. The Python itself lives in public/coach/coach.py
// and its scenarios in public/coach/coach_rules.csv, both editable without a
// rebuild.

import type { Transaction } from '../types';
import { currencySymbol } from './format';

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_INDEX = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export interface CoachTipResult {
  id: string;
  title: string;
  message: string;
}

export interface CoachMetrics {
  balance: number;
  total_in: number;
  total_out: number;
  savings_rate: number;
  food_share: number;
  entertainment_share: number;
  travel_share: number;
  stationery_share: number;
  days_since_income: number;
  transaction_count: number;
}

export interface CoachOutput {
  metrics: CoachMetrics;
  tips: CoachTipResult[];
}

interface PyodideInterface {
  globals: { set: (name: string, value: unknown) => void; get: (name: string) => unknown };
  runPythonAsync: (code: string) => Promise<unknown>;
}

interface PyodideWindow {
  loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideInterface>;
}

let pyodidePromise: Promise<PyodideInterface> | null = null;
let coachSourcePromise: Promise<{ py: string; rules: string }> | null = null;

/** Inject the Pyodide loader script once, resolving when `loadPyodide` exists. */
function loadPyodideScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as PyodideWindow).loadPyodide) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-pyodide]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Pyodide.')));
      return;
    }
    const script = document.createElement('script');
    script.src = `${PYODIDE_INDEX}pyodide.js`;
    script.async = true;
    script.dataset.pyodide = 'true';
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('Failed to load Pyodide.')));
    document.head.appendChild(script);
  });
}

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadPyodideScript();
      const loader = (window as PyodideWindow).loadPyodide;
      if (!loader) throw new Error('Pyodide loader unavailable.');
      return loader({ indexURL: PYODIDE_INDEX });
    })().catch((err) => {
      // Allow a later retry if loading failed.
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

/** Fetch the Python source and the editable rules CSV from /public/coach. */
async function getCoachSource(): Promise<{ py: string; rules: string }> {
  if (!coachSourcePromise) {
    coachSourcePromise = (async () => {
      const base = import.meta.env.BASE_URL ?? '/';
      const [pyRes, rulesRes] = await Promise.all([
        fetch(`${base}coach/coach.py`),
        fetch(`${base}coach/coach_rules.csv`),
      ]);
      if (!pyRes.ok || !rulesRes.ok) throw new Error('Could not load the coach files.');
      const [py, rules] = await Promise.all([pyRes.text(), rulesRes.text()]);
      return { py, rules };
    })().catch((err) => {
      coachSourcePromise = null;
      throw err;
    });
  }
  return coachSourcePromise;
}

/** Transactions pared down to the plain shape the Python coach expects. */
function toPyTransactions(transactions: Transaction[]): string {
  return JSON.stringify(
    transactions.map((t) => ({
      date: t.date,
      type: t.type,
      category: t.category,
      amount: t.amount,
    })),
  );
}

/**
 * Run the Python coach over the given transactions and return its advice.
 * Loads Pyodide + the coach source on first call; later calls reuse both.
 */
export async function runPythonCoach(transactions: Transaction[]): Promise<CoachOutput> {
  const [pyodide, source] = await Promise.all([getPyodide(), getCoachSource()]);

  pyodide.globals.set('walt_transactions_json', toPyTransactions(transactions));
  pyodide.globals.set('walt_rules_csv', source.rules);

  // Define analyze(), then call it with the globals we just set.
  await pyodide.runPythonAsync(source.py);
  const raw = await pyodide.runPythonAsync('analyze(walt_transactions_json, walt_rules_csv)');

  const parsed = JSON.parse(String(raw)) as CoachOutput;

  // Rules keep amounts currency-neutral with a {cur} placeholder; swap in the
  // user's actual currency symbol so advice reads in their currency, not ₹.
  const symbol = currencySymbol();
  const tips = parsed.tips.map((tip) => ({
    ...tip,
    title: tip.title.split('{cur}').join(symbol),
    message: tip.message.split('{cur}').join(symbol),
  }));

  return { ...parsed, tips };
}
