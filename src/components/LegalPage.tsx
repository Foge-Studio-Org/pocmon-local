import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { BrandLogo } from './BrandLogo';
import { Icon } from './ui/Icon';

type LegalKind = 'privacy' | 'terms';

interface LegalPageProps {
  page: LegalKind;
  onBack: () => void;
  onNavigate: (page: LegalKind) => void;
}

/** In-app Privacy Policy / Terms & Conditions pages. The policy describes what
 *  the code stores and sends: update it whenever that changes. */
export function LegalPage({ page, onBack, onNavigate }: LegalPageProps): JSX.Element {
  const isPrivacy = page === 'privacy';

  // Open each legal page at the top, not wherever the previous view was scrolled.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <PageShell onBack={onBack}>
      <div>
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>
        <p className="font-body text-body-sm text-ink-secondary mt-gutter-sm">
          Last updated: 24 December 2026
        </p>
      </div>

      {isPrivacy ? <PrivacyBody /> : <TermsBody onNavigate={onNavigate} />}

      <div className="pt-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate(isPrivacy ? 'terms' : 'privacy')}
          className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          <Icon name="description" className="text-title-md" />
          {isPrivacy ? 'Read the Terms & Conditions' : 'Read the Privacy Policy'}
        </button>
      </div>
    </PageShell>
  );
}

/** The header and layout of a public reading page, with a way back. */
export function PageShell({ onBack, children }: { onBack: () => void; children: ReactNode }): JSX.Element {
  const wrap = 'mx-auto max-w-3xl px-page-margin-mobile lg:px-page-margin-web';

  return (
    <div className="min-h-screen bg-mint-cream text-ink-primary">
      <header className="sticky top-0 z-40 bg-mint-cream border-b border-ink-primary">
        <div className={`${wrap} h-[72px] flex items-center gap-gutter-lg`}>
          <button type="button" onClick={onBack} className="flex items-center">
            <BrandLogo />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-sm text-label-md ml-auto min-h-[44px]"
          >
            <Icon name="arrow_back" className="text-title-md" />
            Back
          </button>
        </div>
      </header>

      <main className={`${wrap} py-section flex flex-col gap-gutter-lg`}>{children}</main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <h2 className="font-display text-headline-sm mt-gutter-md">{title}</h2>
      {children}
    </section>
  );
}

const pClass = 'font-body text-body-md text-ink-primary max-w-[68ch]';
const ulClass = 'font-body text-body-md text-ink-primary list-disc pl-5 flex flex-col gap-gutter-xs max-w-[68ch]';
const mailClass = 'font-bold underline';

/** Each account type keeps data in a different place, so they are shown side by side. */
const ACCOUNTS = [
  {
    title: 'Email account',
    rows: [
      ['Where it is kept', 'In this browser, on this device. It is not sent to Foge Studio.'],
      ['Account details', 'Name, email, country and the day you joined, plus any date of birth and phone number you add.'],
      [
        'Password',
        'Only a one-way hash is kept, not the password itself. It does not stop other people who use this browser from reading your entries. Choose a password you do not use anywhere else.',
      ],
      ['If you lose the device', 'Your entries are lost. There is no copy we can restore.'],
    ],
  },
  {
    title: 'Google account',
    rows: [
      ['Where it is kept', 'In Google Firebase, with a copy in each browser where you sign in.'],
      [
        'Account details',
        'Name, email, account ID and the address of your profile photo from Google, plus any country, date of birth and phone number you add.',
      ],
      ['Password', 'Google handles sign-in. Pocmon never receives your Google password.'],
      [
        'Sign-in records',
        'When you created the account and last signed in, your IP address, and your browser type.',
      ],
      ['If you lose the device', 'Sign in on another device to see your entries again.'],
    ],
  },
] as const;

function PrivacyBody(): JSX.Element {
  return (
    <>
      <p className={pClass}>
        Pocmon is a money tracker for students, made by Foge Studio. This policy explains what Pocmon
        stores, where it is kept, and how to have it removed. Pocmon does not connect to your bank, show
        advertising or sell your data.
      </p>

      <Section title="1. Where your data is kept">
        <p className={pClass}>This depends on how you sign in.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg mt-gutter-sm">
          {ACCOUNTS.map((account) => (
            <div key={account.title} className="rounded-lg border border-light-outline p-gutter-lg">
              <h3 className="font-display text-title-md">{account.title}</h3>
              <dl className="mt-gutter-md flex flex-col gap-gutter-md font-body text-body-sm">
                {account.rows.map(([term, detail]) => (
                  <div key={term}>
                    <dt className="text-ink-secondary">{term}</dt>
                    <dd className="text-ink-primary">{detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Section>

      <Section title="2. What you enter">
        <ul className={ulClass}>
          <li>
            <b>Entries:</b> the amount, date, category and note for money you receive or spend.
          </li>
          <li>
            <b>Plans:</b> your monthly budget, savings targets and day limits.
          </li>
          <li>
            <b>Settings:</b> light or dark mode, whether you have answered the storage and
            notification messages, which badges you have been shown, and how many wrong passwords were
            typed in a row.
          </li>
        </ul>
        <p className={pClass}>
          Notes are free text. Please do not put card numbers, account numbers or passwords in them.
        </p>
      </Section>

      <Section title="3. How it is used">
        <ul className={ulClass}>
          <li>Your entries and plans are used to work out your balance, budget, streak, badges and savings targets.</li>
          <li>
            Your country sets the currency you see. Date of birth and phone number are optional, and are
            only shown on your own profile.
          </li>
          <li>Your email identifies your account when you sign in.</li>
          <li>
            Money Coach calculates its answers inside your browser. Your questions are not sent to an AI
            service, and the conversation is not saved.
          </li>
        </ul>
      </Section>

      <Section title="4. Who else is involved">
        <ul className={ulClass}>
          <li>
            <b>Google Firebase</b> signs in Google accounts and stores their data. Google may process it
            outside your country. To sign you in safely, it also records your IP address and browser type.
            Google says it keeps those IP addresses for a few weeks, and removes other sign-in details
            within 180 days of the account being deleted. Foge Studio manages the Firebase project and has
            administrator access to the data in it.
          </li>
          <li>
            <b>Our hosting provider</b> receives your IP address and browser type when it delivers the app
            to your browser.
          </li>
        </ul>
        <p className={pClass}>
          Google describes how it handles data in the{' '}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noreferrer"
            className={mailClass}
          >
            Google Privacy Policy
          </a>
          . Pocmon has no advertising or analytics trackers.
        </p>
      </Section>

      <Section title="5. Browser storage and notifications">
        <p className={pClass}>
          Pocmon uses your browser's storage to keep you signed in and to hold your entries and settings.
          It is needed for the app to work and is not used to follow you on other sites.
        </p>
        <p className={pClass}>
          Notifications are optional and are created on your device. They do not show amounts or
          categories, and logging out clears them. You can turn them off in your browser or phone settings.
        </p>
      </Section>

      <Section title="6. Keeping and deleting your data">
        <ul className={ulClass}>
          <li>
            <b>Deleting your account:</b> open Profile and choose Delete account. This removes your profile
            and entries from this browser and, for a Google account, from the cloud. It cannot be undone.
            If you connected a Google account from an email account, each has its own copy, so delete both.
          </li>
          <li>
            <b>Logging out of an email account</b> does not delete anything. Your entries stay in the
            browser. Some browsers, such as Safari, can remove them if you do not open Pocmon for a week or
            more, so download a copy from Profile now and then.
          </li>
          <li>
            <b>Logging out of a Google account</b> removes the copy in that browser, unless it has changes
            that are not in the cloud yet. If you did not log out of another browser, clear this site's
            data there.
          </li>
          <li>
            <b>If you cannot sign in to your Google account,</b> email us and we will check the request and
            delete the data.
          </li>
        </ul>
        <p className={pClass}>Google account data is kept until you delete the account or ask us to.</p>
      </Section>

      <Section title="7. Your rights">
        <p className={pClass}>
          You can see, change and delete your data in the app, and download or restore a copy from Profile. Date of
          birth cannot be edited once it is set, so email us if it is wrong on a Google account. Depending
          on where you live, you may also have the right to withdraw consent, or complain to your data
          protection authority.
        </p>
      </Section>

      <Section title="8. Students under 18">
        <p className={pClass}>
          If you are under 18, ask a parent or guardian to read this policy and agree before you create an
          account. The sign-up form asks you to confirm this. If a child has used a Google account with
          Pocmon without that agreement, a parent or guardian can email us to have the data deleted.
        </p>
      </Section>

      <Section title="9. Changes and contact">
        <p className={pClass}>
          When the way Pocmon handles data changes, we will update this page and the date at the top. For
          questions or requests, email Foge Studio at{' '}
          <a href="mailto:fogestudio.in@gmail.com" className={mailClass}>
            fogestudio.in@gmail.com
          </a>
          .
        </p>
      </Section>
    </>
  );
}

function TermsBody({ onNavigate }: { onNavigate: (page: LegalKind) => void }): JSX.Element {
  return (
    <>
      <Section title="1. Agreement">
        <p className={pClass}>
          By creating an account or using Pocmon, you agree to these terms. If you don't agree, please
          don't use the app. If you're under the age of digital consent in your country, a parent or
          guardian must agree on your behalf.
        </p>
      </Section>
      <Section title="2. What Pocmon is">
        <p className={pClass}>
          Pocmon helps students record spending, set a monthly budget and plan savings. It is for
          guidance and education only. <b>Pocmon is not a bank, a payment service, or a licensed
          financial adviser</b>, and answers from Money Coach are not professional financial advice.
        </p>
      </Section>
      <Section title="3. Your account">
        <ul className={ulClass}>
          <li>Keep your login details secure; you're responsible for activity on your account.</li>
          <li>Give accurate information when you sign up.</li>
          <li>Don't share your account or use someone else's without permission.</li>
        </ul>
      </Section>
      <Section title="4. Acceptable use">
        <p className={pClass}>
          Don't misuse Pocmon. That means no attempting to break, overload, or reverse-engineer the
          service, no uploading harmful content, and no using it to break the law.
        </p>
      </Section>
      <Section title="5. Your data">
        <p className={pClass}>
          The finance data you enter stays yours. How we handle it is described in our{' '}
          <button type="button" onClick={() => onNavigate('privacy')} className="font-bold underline">
            Privacy Policy
          </button>
          . You're responsible for the accuracy of what you enter.
        </p>
      </Section>
      <Section title="6. Availability">
        <p className={pClass}>
          We work to keep Pocmon running, but we can't promise it will always be available or error-free.
          Features may change or be removed.
        </p>
      </Section>
      <Section title="7. Limitation of liability">
        <p className={pClass}>
          Pocmon is provided "as is." To the extent allowed by law, we aren't liable for financial
          decisions you make, or for losses arising from using the app. Always use your own judgement
          with money.
        </p>
      </Section>
      <Section title="8. Ending your use">
        <p className={pClass}>
          You can stop using Pocmon at any time. The Privacy Policy explains how to delete your data. We may suspend accounts that break
          these terms.
        </p>
      </Section>
      <Section title="9. Changes">
        <p className={pClass}>
          We may update these terms and will change the date at the top when we do. Continuing to use Pocmon means you accept the updated terms.
        </p>
      </Section>
      <Section title="10. Contact">
        <p className={pClass}>
          Questions about these terms? Email{' '}
          <a href="mailto:fogestudio.in@gmail.com" className={mailClass}>
            fogestudio.in@gmail.com
          </a>
          .
        </p>
      </Section>
    </>
  );
}
