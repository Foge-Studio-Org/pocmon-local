import type { Transaction, TransactionFilters } from '../types';

/** Apply category / type / date-range / search filters to a transaction list. */
export function applyFilters(
  transactions: readonly Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  const search = filters.search.trim().toLowerCase();

  return transactions.filter((t) => {
    if (filters.category !== 'All' && t.category !== filters.category) return false;
    if (filters.type !== 'all' && t.type !== filters.type) return false;
    if (filters.fromDate && t.date < filters.fromDate) return false;
    if (filters.toDate && t.date > filters.toDate) return false;
    if (search) {
      const haystack = `${t.note ?? ''} ${t.category}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function filtersAreActive(filters: TransactionFilters): boolean {
  return (
    filters.category !== 'All' ||
    filters.type !== 'all' ||
    filters.fromDate !== '' ||
    filters.toDate !== '' ||
    filters.search.trim() !== ''
  );
}
