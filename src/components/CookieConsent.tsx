import { useEffect, useState } from 'react';
import { HERE } from '../utils/native';

const CONSENT_KEY = 'moneywise.cookieConsent';

/**
 * First-run storage notice. Local profiles stay in this browser and Google
 * accounts also sync to Firebase; there is no ad tracking, so this is a one-time
 * acknowledgement, remembered in localStorage.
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
      className="storage-notice fixed inset-x-4 bottom-4 z-[60] mx-auto w-auto max-w-xl comic-card shadow-comic-lg p-gutter-md flex items-center gap-gutter-md"
    >
      <p className="font-body text-body-sm text-ink-secondary flex-1 text-pretty">
        Pocmon saves your data in this {HERE}. With a Google account, it’s also stored in the cloud. No ad tracking.
      </p>
      <button
        type="button"
        onClick={accept}
        className="comic-btn comic-cta press px-gutter-lg text-label-md min-h-[44px] shrink-0"
      >
        Got it
      </button>
    </div>
  );
}
