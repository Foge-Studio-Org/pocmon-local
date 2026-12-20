import type { Badge } from '../types';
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
        of {badges.length} badges unlocked
      </p>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className={`flex flex-col items-center text-center gap-gutter-xs rounded-lg border-2 border-ink-primary shadow-comic-sm p-gutter-lg transition-colors duration-state-change ${
              badge.unlocked
                ? 'bg-mint-sage text-ink-primary'
                : 'bg-surface-paper text-ink-secondary opacity-70'
            }`}
            title={badge.description}
          >
            <span
              className={`comic-badge rounded-full w-11 h-11 shrink-0 ${
                badge.unlocked
                  ? 'bg-ink-primary text-mint-cream'
                  : 'bg-mint-cream text-ink-secondary'
              }`}
            >
              <Icon name={badge.unlocked ? badge.icon : 'lock'} className="text-headline-sm" />
            </span>
            <span className="font-label text-label-md">{badge.label}</span>
            <span className="font-body text-body-sm leading-tight">{badge.description}</span>
            <div
              aria-hidden="true"
              className="mt-gutter-xs w-full h-2 rounded-full bg-surface-paper border-2 border-ink-primary overflow-hidden"
            >
              <div
                className="h-full bg-ink-primary transition-[width] duration-state-change"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, badge.progress)) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
