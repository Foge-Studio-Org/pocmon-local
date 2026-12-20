import { useEffect, useState } from 'react';
import { Icon } from './ui/Icon';

const CONSENT_KEY = 'moneywise.cookieConsent';

/**
 * First-run cookie / storage notice. Pocmon keeps everything in this browser's
 * local storage — no servers, no tracking — so this is a one-time acknowledgement
 * rather than a tracking-consent gate. The choice is remembered in localStorage
 * so it never shows again.
 */
export function CookieConsent(): JSX.Element | null {
  const [visible, setVisible] = useState(false);

  // Show only if the user hasn't acknowledged before. Checked after mount so
  // server-less static hosting never flashes it on a return visit.
  useEffect(() => {
    try {
      if (localStorage.getItem(CONSENT_KEY) === null) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const accept = (): void => {
    try {
      localStorage.setItem(CONSENT_KEY, 'accepted');
    } catch {
      /* ignore — still dismiss for this session */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie and storage notice"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto w-auto max-w-xl comic-card p-gutter-lg flex flex-col sm:flex-row items-start sm:items-center gap-gutter-md"
    >
      <span className="comic-badge w-10 h-10 bg-mint-sage text-ink-primary shrink-0">
        <Icon name="cookie" className="text-title-md" />
      </span>
      <p className="font-body text-body-sm text-ink-secondary flex-1 text-pretty">
        Pocmon stores your profile and finance data in this browser on this machine (local storage).
        It never leaves your device, and there's no ad tracking.
      </p>
      <button
        type="button"
        onClick={accept}
        className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px] shrink-0 self-stretch sm:self-auto"
      >
        <Icon name="check" className="text-title-md" />
        Got it
      </button>
    </div>
  );
}
