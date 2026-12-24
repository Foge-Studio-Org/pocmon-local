import type { TransactionCategory } from '../types';

/** Category colours. The values live in index.css so they adapt to dark mode. */
export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  // Income categories (shown on history rows only)
  'Pocket Money': 'var(--cat-4)',
  'Part Time Work': 'var(--cat-3)',
  // Expense categories (drive the donut + bars)
  Food: 'var(--cat-1)',
  Travel: 'var(--cat-2)',
  Stationery: 'var(--cat-3)',
  Entertainment: 'var(--cat-4)',
  Other: 'var(--cat-5)',
};

/** Text or icon colour that reads on the given category colour. */
export function onCategory(color: string): string {
  return color.replace('--cat', '--on-cat');
}
