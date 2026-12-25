import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useBackButton } from '../../utils/native';
import { Icon } from './Icon';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Centred dialog on desktop, bottom sheet on mobile. */
export function Modal({ title, onClose, children }: ModalProps): JSX.Element {
  useBackButton(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      // Above the storage and notification notices, which would hide the buttons on a phone.
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-ink-primary/40 p-0 sm:p-gutter-xl"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[440px] max-h-[92vh] overflow-y-auto mw-scroll bg-surface-paper border-2 border-ink-primary rounded-t-2xl sm:rounded-lg border-b-0 sm:border-b-2 sm:shadow-comic-lg p-gutter-xl flex flex-col gap-gutter-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-gutter-md">
          <h2 className="font-display text-headline-sm text-ink-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="comic-btn press w-11 h-11 shrink-0"
          >
            <Icon name="close" className="text-headline-sm" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
