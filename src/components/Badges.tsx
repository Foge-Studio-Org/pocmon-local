import type { Badge } from '../types';
import { Coin } from './ui/Coin';
import { Icon } from './ui/Icon';

interface BadgesProps {
  badges: Badge[];
}

export function Badges({ badges }: BadgesProps): JSX.Element {
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <p className="font-body text-body-md text-light-on-surface-variant">
        <span className="font-headline text-title-md text-light-on-surface tabular-nums">
          {unlockedCount}
        </span>{' '}
        of {badges.length} badges unlocked. Badges follow your current entries, budget and targets, so one can lock again when those change.
      </p>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className={`flex flex-col items-center text-center gap-gutter-xs rounded-lg border-2 border-ink-primary shadow-comic-sm p-gutter-lg transition-colors duration-state-change ${
              badge.unlocked
                ? 'bg-mint-sage text-ink-primary'
                : 'bg-surface-paper text-ink-secondary'
            }`}
            title={badge.description}
          >
            {badge.unlocked ? (
              <Coin icon={badge.icon} className="w-14 h-14" />
            ) : (
              <span className="comic-badge rounded-full w-14 h-14 shrink-0 bg-mint-cream text-ink-secondary">
                <Icon name="lock" className="text-headline-sm" />
              </span>
            )}
            <span className="font-label text-label-md">{badge.label}</span>
            <span className="font-body text-body-sm leading-tight">{badge.description}</span>
            <div
              aria-hidden="true"
              className="mt-gutter-xs w-full h-2 rounded-full bg-surface-paper border-2 border-ink-primary overflow-hidden"
            >
              <div
                className="h-full bg-light-primary transition-[width] duration-state-change"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, badge.progress)) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
