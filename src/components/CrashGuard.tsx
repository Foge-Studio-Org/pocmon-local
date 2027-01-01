import { Component } from 'react';
import type { ReactNode } from 'react';

/** Shown instead of a blank screen when the app fails. The person decides whether to send the details. */
export class CrashGuard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    // Mail apps drop long links, and the first lines say where it failed.
    const details = `\n\nWhat were you doing when it happened?\n\n\n${navigator.userAgent}\n${(error.stack ?? String(error)).slice(0, 1200)}`;
    return (
      <main role="alert" className="min-h-screen bg-mint-cream text-ink-primary flex items-center justify-center p-page-margin-mobile">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <h1 className="font-display text-headline-md">Pocmon stopped working</h1>
          <p className="font-body text-body-md">
            The entries you saved are still there. Reload to carry on. If this keeps happening, email us the
            details so that we can fix it. You can read the message before you send it.
          </p>
          <div className="flex flex-wrap gap-gutter-md">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              Reload
            </button>
            <a
              href={`mailto:fogestudio.support@gmail.com?subject=${encodeURIComponent('Pocmon stopped working')}&body=${encodeURIComponent(details)}`}
              className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              Email the details
            </a>
          </div>
        </div>
      </main>
    );
  }
}
