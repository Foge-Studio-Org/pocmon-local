import type { TransactionCategory } from '../types';

/**
 * Category → walt-palette colour. Strict palette lock: categories cycle through
 * ink (#202734), slate (#36415A), mint-sage (#B7D894) and mint-cream (#E0F8C7)
 * only. Chart marks pair these with 2px ink borders / labels for legibility.
 */
export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  // Income categories (shown on history rows only)
  'Pocket Money': '#B7D894', // mint-sage
  'Part Time Work': '#36415A', // ink-secondary
  // Expense categories (drive the donut + bars)
  Food: '#202734', // ink-primary
  Travel: '#B7D894', // mint-sage
  Stationery: '#36415A', // ink-secondary
  Entertainment: '#E0F8C7', // mint-cream
  Other: '#202734', // ink-primary
};

/** Dark palette fills that need a light (cream) foreground for contrast. */
const DARK_FILLS = new Set(['#202734', '#36415A']);

/** Foreground ink/cream that reads against a given category fill. */
export function onCategory(color: string): string {
  return DARK_FILLS.has(color) ? '#E0F8C7' : '#202734';
}
