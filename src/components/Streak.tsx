import { Icon } from './ui/Icon';

interface StreakProps {
  days: number;
}

export function Streak({ days }: StreakProps): JSX.Element {
  const active = days > 0;
  return (
    <div
      className={`flex items-center gap-gutter-lg rounded-lg border-2 border-ink-primary shadow-comic p-gutter-lg ${
        active ? 'bg-ink-primary text-surface-paper' : 'bg-surface-paper text-ink-primary'
      }`}
    >
      <span
        className={`comic-badge rounded-full w-14 h-14 shrink-0 ${
          active ? 'bg-mint-sage text-ink-primary' : 'bg-mint-cream text-ink-primary'
        }`}
      >
        <Icon name="local_fire_department" className="text-headline-md" />
      </span>
      <div className="flex flex-col">
        <span className="font-mono font-bold text-headline-md tabular-nums">
          {days} {days === 1 ? 'day' : 'days'}
        </span>
        <span className="font-body text-body-md opacity-90">
          {active
            ? 'No-spend streak — keep it going!'
            : 'Spent today. Start a no-spend streak tomorrow.'}
        </span>
      </div>
    </div>
  );
}
