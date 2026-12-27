import type { ReactNode } from 'react';
import { PageShell } from './LegalPage';
import { Icon } from './ui/Icon';

const ADDRESS = 'pocmon.pocmon-local.workers.dev';

const STEPS: { icon: string; title: string; text: ReactNode }[] = [
  {
    icon: 'explore',
    title: 'Open Pocmon in Safari',
    text: (
      <>
        On your iPhone, open Safari and go to <strong className="font-bold whitespace-nowrap">{ADDRESS}</strong>.
      </>
    ),
  },
  {
    icon: 'share',
    title: 'Tap Share',
    text: 'It is the square with an arrow pointing up. If you can’t see it, tap the menu button beside the address first, then Share.',
  },
  {
    icon: 'add_square',
    title: 'Tap Add to Home Screen',
    text: 'You may need to scroll down the list. If it isn’t there, tap Edit Actions at the bottom and add it.',
  },
  {
    icon: 'check',
    title: 'Tap Add',
    text: 'If you see a switch called Open as Web App, leave it on, so Pocmon opens full screen without the Safari bars.',
  },
  {
    icon: 'phone',
    title: 'Open Pocmon from its icon',
    text: 'Create your account or sign in there, not in Safari.',
  },
];

/** How to put Pocmon on an iPhone's Home Screen, since there is no App Store app. */
export function IphonePage({ onBack }: { onBack: () => void }): JSX.Element {
  return (
    <PageShell onBack={onBack}>
      <div className="flex flex-col-reverse gap-gutter-xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-balance">Add Pocmon to your iPhone</h1>
          <p className="font-body text-body-lg text-ink-secondary mt-gutter-md max-w-[52ch] text-pretty">
            Pocmon isn’t in the App Store. You can put it on your Home Screen from Safari instead, and open it like
            any other app.
          </p>
        </div>
        <figure className="flex shrink-0 flex-col items-center gap-gutter-xs self-start sm:self-center">
          <img src="/apple-touch-icon.png" alt="" width="96" height="96" className="rounded-[22px]" />
          <figcaption className="font-label text-label-md">Pocmon</figcaption>
        </figure>
      </div>

      <ol className="mt-gutter-md flex flex-col border-t border-light-outline">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex items-start gap-gutter-lg border-b border-light-outline py-gutter-xl">
            <span aria-hidden="true" className="w-7 shrink-0 font-display text-headline-sm text-light-primary">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-headline-sm">{step.title}</h2>
              <p className="mt-gutter-xs font-body text-body-md text-ink-secondary max-w-[60ch] text-pretty">{step.text}</p>
            </div>
            <Icon name={step.icon} className="shrink-0 text-display-lg-mobile text-light-primary" />
          </li>
        ))}
      </ol>

      <section className="flex flex-col gap-gutter-sm">
        <h2 className="font-display text-headline-sm mt-gutter-md">Already using Pocmon in Safari?</h2>
        <p className="font-body text-body-md max-w-[68ch] text-pretty">
          Your iPhone keeps the Home Screen app and Safari apart, so an email account you made in Safari won’t be in
          the app. To bring your entries with you, connect a Google account from Profile in Safari, then sign in with
          the same Google account in the app.
        </p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2 className="font-display text-headline-sm mt-gutter-md">Before you remove the icon</h2>
        <p className="font-body text-body-md max-w-[68ch] text-pretty">
          With an email account, your entries are only on your iPhone, and deleting the app from your Home Screen can
          delete them too. Download a copy from Profile first. Entries in a Google account stay in the cloud.
        </p>
      </section>
    </PageShell>
  );
}
