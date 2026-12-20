import type {
  FinanceData,
  PlanPromise,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types';

export const DEMO_USER_ID = 'demo-student';
export const DEMO_USER_ID_2 = 'demo-student-2';

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Returns a date `offset` days from `base` (negative = past, positive = future). */
function shiftDays(base: Date, offset: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + offset);
  return d;
}

interface Seed {
  daysAgo: number;
  type: TransactionType;
  category: TransactionCategory;
  amount: number;
  note: string;
}

// A realistic ~5 week student ledger. Designed so that:
//  - the balance is healthy and partway to the savings goal,
//  - current-month spending sits in the "warning" budget band,
//  - "Food" is the dominant spending category,
//  - a short no-spend streak is active (last spend was 2 days ago),
//  - an income today keeps the inactivity alert quiet.
const SEEDS: Seed[] = [
  { daysAgo: 0, type: 'in', category: 'Pocket Money', amount: 500, note: 'Weekend top-up from dad' },
  { daysAgo: 2, type: 'out', category: 'Food', amount: 180, note: 'Canteen lunch + chai' },
  { daysAgo: 3, type: 'out', category: 'Travel', amount: 60, note: 'Bus pass recharge' },
  { daysAgo: 4, type: 'out', category: 'Entertainment', amount: 250, note: 'Movie with friends' },
  { daysAgo: 5, type: 'out', category: 'Food', amount: 140, note: 'Samosa run' },
  { daysAgo: 6, type: 'out', category: 'Stationery', amount: 420, note: 'Second-hand DSA textbook' },
  { daysAgo: 7, type: 'in', category: 'Pocket Money', amount: 2000, note: 'Weekly allowance' },
  { daysAgo: 8, type: 'out', category: 'Food', amount: 90, note: 'Cold coffee' },
  { daysAgo: 9, type: 'out', category: 'Travel', amount: 120, note: 'Auto to station' },
  { daysAgo: 10, type: 'out', category: 'Food', amount: 210, note: 'Pizza slice + fries' },
  { daysAgo: 11, type: 'out', category: 'Other', amount: 75, note: 'Printouts & stationery' },
  { daysAgo: 12, type: 'in', category: 'Part Time Work', amount: 1200, note: 'Weekend tutoring' },
  { daysAgo: 13, type: 'out', category: 'Entertainment', amount: 199, note: 'Music streaming' },
  { daysAgo: 14, type: 'in', category: 'Pocket Money', amount: 2000, note: 'Weekly allowance' },
  { daysAgo: 15, type: 'out', category: 'Food', amount: 160, note: 'Dosa breakfast' },
  { daysAgo: 16, type: 'out', category: 'Travel', amount: 80, note: 'Shared cab' },
  { daysAgo: 18, type: 'out', category: 'Food', amount: 130, note: 'Momos' },
  { daysAgo: 19, type: 'out', category: 'Stationery', amount: 150, note: 'Notebook set' },
  { daysAgo: 21, type: 'in', category: 'Pocket Money', amount: 2000, note: 'Weekly allowance' },
  { daysAgo: 22, type: 'out', category: 'Food', amount: 175, note: 'Burger combo' },
  { daysAgo: 24, type: 'out', category: 'Entertainment', amount: 300, note: 'Arcade evening' },
  { daysAgo: 26, type: 'out', category: 'Travel', amount: 55, note: 'Metro token' },
  { daysAgo: 28, type: 'in', category: 'Part Time Work', amount: 1500, note: 'Campus event help' },
  { daysAgo: 30, type: 'out', category: 'Food', amount: 145, note: 'Tiffin top-up' },
  { daysAgo: 33, type: 'out', category: 'Other', amount: 200, note: 'Phone recharge' },
];

/** Build the demo ledger relative to "now" so charts & alerts stay lively. */
export function buildDemoFinanceData(now: Date = new Date()): FinanceData {
  const transactions: Transaction[] = SEEDS.map((seed, index) => {
    const when = shiftDays(now, -seed.daysAgo);
    // Deterministic createdAt: older rows get smaller timestamps.
    const createdAt = when.getTime() + (SEEDS.length - index);
    return {
      id: `demo-${index}`,
      date: iso(when),
      type: seed.type,
      category: seed.category,
      amount: seed.amount,
      note: seed.note,
      createdAt,
    };
  });

  const goalDate = shiftDays(now, 45);
  const nowMs = now.getTime();

  // Keep-up promises: one kept (spent ₹140 ≤ ₹300), one broken (spent ₹250 > ₹100),
  // and one still pending in the future.
  const promises: PlanPromise[] = [
    { id: 'demo-promise-kept', date: iso(shiftDays(now, -5)), limit: 300, createdAt: now.getTime() - 5 },
    { id: 'demo-promise-broken', date: iso(shiftDays(now, -4)), limit: 100, createdAt: now.getTime() - 4 },
    { id: 'demo-promise-future', date: iso(shiftDays(now, 3)), limit: 150, createdAt: now.getTime() },
  ];

  return {
    transactions,
    goal: { targetAmount: 10000, targetDate: iso(goalDate) },
    budget: { monthlyLimit: 4000 },
    promises,
    targets: [
      {
        id: 'demo-target-1',
        label: 'New headphones',
        amount: 8000,
        targetDate: iso(shiftDays(now, 40)),
        createdAt: nowMs - 2,
      },
      {
        id: 'demo-target-2',
        label: 'Weekend trip',
        amount: 3000,
        targetDate: iso(shiftDays(now, 20)),
        createdAt: nowMs - 1,
      },
    ],
  };
}
