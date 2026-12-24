import type { Badge } from '../types';
import { Modal } from './ui/Modal';
import { Coin } from './ui/Coin';

interface BadgeEarnedProps {
  badges: Badge[];
  firstName: string;
  onClose: () => void;
}

/** Shown once for each badge, at the moment it is earned. */
export function BadgeEarned({ badges, firstName, onClose }: BadgeEarnedProps): JSX.Element {
  const [first] = badges;
  const single = badges.length === 1;
  return (
    <Modal title={single ? `Well done, ${firstName}` : `${badges.length} new badges, ${firstName}`} onClose={onClose}>
      {single ? (
        <div className="flex flex-col items-center text-center gap-gutter-lg">
          <div className="coin-strike">
            <Coin name={firstName} detail={first.label} icon={first.icon} className="w-44 h-44" />
          </div>
          <div>
            <p className="font-display text-headline-sm text-ink-primary">{first.label}</p>
            <p className="font-body text-body-md text-ink-secondary text-pretty">{first.description}</p>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-md">
          {badges.map((badge) => (
            <li key={badge.id} className="flex items-center gap-gutter-md">
              <Coin icon={badge.icon} className="coin-strike w-14 h-14" />
              <div>
                <p className="font-display text-title-md text-ink-primary">{badge.label}</p>
                <p className="font-body text-body-sm text-ink-secondary">{badge.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" autoFocus onClick={onClose} className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]">
        Keep going
      </button>
    </Modal>
  );
}
