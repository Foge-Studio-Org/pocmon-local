import type { ReactNode } from 'react';
import { TRANSACTION_CATEGORIES } from '../types';
import type { CategoryFilter, TransactionFilters, TypeFilter } from '../types';
import { Icon } from './ui/Icon';

interface FiltersProps {
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
  onReset: () => void;
  active: boolean;
}

export function Filters({ filters, onChange, onReset, active }: FiltersProps): JSX.Element {
  const set = <K extends keyof TransactionFilters>(
    key: K,
    value: TransactionFilters[K],
  ): void => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Search */}
      <div className="comic-input-wrap flex items-center gap-gutter-xs rounded-md bg-surface-paper border-2 border-ink-primary shadow-comic-sm px-gutter-lg focus-within:bg-mint-cream focus-within:shadow-comic transition-all duration-state-change">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => set('search', e.target.value)}
          placeholder="Search notes and categories"
          aria-label="Search transactions"
          className="flex-1 min-w-0 bg-transparent py-gutter-md font-mono text-body-md text-ink-primary outline-none"
        />
        <Icon name="search" className="text-title-md text-ink-primary shrink-0" />
      </div>

      {/* Type / category filter pills */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {(
          [
            { value: 'all', label: 'All' },
            { value: 'in', label: 'Received' },
            { value: 'out', label: 'Spent' },
          ] as { value: TypeFilter; label: string }[]
        ).map((chip) => {
          const activeChip = filters.type === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              aria-pressed={activeChip}
              onClick={() => set('type', chip.value)}
              className={`press inline-flex items-center rounded-md px-3 py-gutter-sm min-h-[44px] font-label text-label-md ${
                activeChip
                  ? 'bg-mint-sage text-ink-primary border-2 border-ink-primary shadow-comic-sm'
                  : 'bg-transparent text-ink-secondary border-2 border-transparent hover:bg-mint-cream'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:max-xl:grid-cols-2 lg:max-xl:[&>:first-child]:col-span-2 gap-gutter-md">
        <LabeledControl label="Category">
          <select
            value={filters.category}
            onChange={(e) => set('category', e.target.value as CategoryFilter)}
            aria-label="Filter by category"
            className="w-full rounded-md bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary"
          >
            <option value="All">All categories</option>
            {TRANSACTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </LabeledControl>

        <LabeledControl label="From">
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => set('fromDate', e.target.value)}
            aria-label="From date"
            className="w-full rounded-md bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary"
          />
        </LabeledControl>

        <LabeledControl label="To">
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => set('toDate', e.target.value)}
            aria-label="To date"
            className="w-full rounded-md bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface outline-none ring-1 ring-light-outline-variant focus:ring-2 focus:ring-light-primary"
          />
        </LabeledControl>
      </div>

      <div>
        <button
          type="button"
          onClick={onReset}
          disabled={!active}
          className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-sm text-label-md"
        >
          <Icon name="filter_off" className="text-title-md" />
          Reset filters
        </button>
      </div>
    </div>
  );
}

function LabeledControl({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      {children}
    </label>
  );
}
