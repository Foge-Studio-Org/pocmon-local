import { useEffect, useState } from 'react';
import { Icon } from './ui/Icon';
import type { NotifyPermission } from '../hooks/useSystemNotifications';

const PROMPT_KEY = 'moneywise.notifyPrompt';

interface NotificationPromptProps {
  /** Current OS notification permission. */
  permission: NotifyPermission;
  /** Ask the browser for permission (must run from this click). */
  onAllow: () => void;
}

/**
 * First-run notification opt-in. Shown once, the first time someone opens the
 * app, inviting them to allow system / mobile notifications so alerts for
 * transactions, promises, streaks and targets go straight to their device.
 * The choice is remembered so it never reappears.
 */
export function NotificationPrompt({ permission, onAllow }: NotificationPromptProps): JSX.Element | null {
  const [visible, setVisible] = useState(false);

  // Only pop up when permission is still undecided and we've not asked before.
  useEffect(() => {
    if (permission !== 'default') return;
    try {
      if (localStorage.getItem(PROMPT_KEY) === null) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [permission]);

  const remember = (): void => {
    try {
      localStorage.setItem(PROMPT_KEY, 'asked');
    } catch {
      /* ignore — still dismiss for this session */
    }
    setVisible(false);
  };

  const allow = (): void => {
    onAllow();
    remember();
  };

  if (!visible || permission !== 'default') return null;

  return (
    <div
      role="dialog"
      aria-label="Turn on notifications"
      className="fixed inset-x-4 bottom-4 z-[70] mx-auto w-auto max-w-xl comic-card p-gutter-lg flex flex-col sm:flex-row items-start sm:items-center gap-gutter-md"
    >
      <span className="comic-badge w-10 h-10 bg-mint-sage text-ink-primary shrink-0">
        <Icon name="notifications_active" className="text-title-md" />
      </span>
      <div className="flex-1 flex flex-col gap-gutter-xs">
        <span className="font-display text-label-lg text-ink-primary">Turn on notifications?</span>
        <p className="font-body text-body-sm text-ink-secondary text-pretty">
          Get alerts on your device for your transactions, promises, streaks and savings targets.
        </p>
      </div>
      <div className="flex items-center gap-gutter-sm shrink-0 self-stretch sm:self-auto">
        <button
          type="button"
          onClick={remember}
          className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={allow}
          className="comic-btn comic-cta press px-gutter-lg py-gutter-md text-label-md min-h-[44px]"
        >
          <Icon name="notifications_active" className="text-title-md" />
          Allow
        </button>
      </div>
    </div>
  );
}
