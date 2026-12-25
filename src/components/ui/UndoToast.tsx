import { useEffect } from 'react';
import { Icon } from './Icon';

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onClose: () => void;
}

/** Offers to bring back what was just deleted. Give it a `key` per item, so each one gets its full time. */
export function UndoToast({ message, onUndo, onClose }: UndoToastProps): JSX.Element {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 6000);
    return () => window.clearTimeout(timer);
    // Only once: the app renders again meanwhile, and that must not restart the time.
  }, []);

  return (
    <div role="status" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-40px)] max-w-md">
      <div className="flex items-center justify-between gap-gutter-md rounded-md bg-ink-primary text-surface-paper border-2 border-ink-primary shadow-comic px-gutter-lg py-gutter-md">
        <span className="flex items-center gap-gutter-sm font-body text-body-md">
          <Icon name="delete" className="text-title-md" />
          {message}
        </span>
        <button
          type="button"
          onClick={onUndo}
          className="press inline-flex items-center gap-gutter-xs rounded-md bg-mint-sage text-ink-primary border-2 border-ink-primary px-gutter-lg py-gutter-xs font-label text-label-md"
        >
          <Icon name="undo" className="text-title-md" />
          Undo
        </button>
      </div>
    </div>
  );
}
