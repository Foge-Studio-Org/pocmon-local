import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './ui/Icon';

type LegalKind = 'privacy' | 'terms';

interface LegalPageProps {
  page: LegalKind;
  onBack: () => void;
  onNavigate: (page: LegalKind) => void;
}

/** In-app Privacy Policy / Terms & Conditions pages. Content mirrors the
 *  standalone Pocmon-site legal pages. Templates, not legal advice. */
export function LegalPage({ page, onBack, onNavigate }: LegalPageProps): JSX.Element {
  const isPrivacy = page === 'privacy';
  const wrap = 'mx-auto max-w-3xl px-page-margin-mobile lg:px-page-margin-web';

  // Open each legal page at the top, not wherever the previous view was scrolled.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <div className="min-h-screen bg-mint-cream text-ink-primary">
      <header className="sticky top-0 z-40 bg-mint-cream border-b-2 border-ink-primary">
        <div className={`${wrap} h-[72px] flex items-center gap-gutter-lg`}>
          <button type="button" onClick={onBack} className="flex items-center gap-gutter-sm">
            <span className="comic-badge w-9 h-9 bg-mint-sage text-ink-primary font-display text-title-md shadow-comic-sm -rotate-3">
              P
            </span>
            <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">Pocmon</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="comic-btn press bg-surface-paper px-gutter-lg py-gutter-sm text-label-md ml-auto min-h-[44px]"
          >
            <Icon name="arrow_back" className="text-title-md" />
            Back to home
          </button>
        </div>
      </header>

      <main className={`${wrap} py-section flex flex-col gap-gutter-lg`}>
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
          <p className="font-mono text-label-sm uppercase tracking-[0.04em] text-ink-secondary mt-gutter-xs">
            Last updated: 19 December 2026
          </p>
        </div>

        <p className="comic-card bg-surface-paper p-gutter-lg font-body text-body-sm">
          This is a plain-language template for a learning prototype, not legal advice. Have a
          professional review it before you rely on it in production.
        </p>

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
      </main>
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

const pClass = 'font-body text-body-md text-ink-primary';
const ulClass = 'font-body text-body-md text-ink-primary list-disc pl-5 flex flex-col gap-gutter-xs';
const mailClass = 'font-bold underline';

function PrivacyBody(): JSX.Element {
  return (
    <>
      <Section title="1. The short version">
        <p className={pClass}>
          Pocmon is a money tracker for students. Your financial entries are yours. We collect as little
          as possible, we don't sell your data, and we tell you plainly what we store and why.
        </p>
      </Section>
      <Section title="2. What we store">
        <ul className={ulClass}>
          <li>
            <b>Your account details</b> — name, email, country, and date of birth, used to set up your
            profile and show the right currency.
          </li>
          <li>
            <b>Your finance data</b> — the transactions, goals, budgets and targets you enter. In this
            prototype this is kept on your own device (in your browser's local storage), not on our
            servers.
          </li>
          <li>
            <b>Basic device info</b> — the browser type and settings needed to make the app work and fix
            bugs.
          </li>
        </ul>
      </Section>
      <Section title="3. What we don't do">
        <ul className={ulClass}>
          <li>We don't sell or rent your personal data to anyone.</li>
          <li>We don't share your spending with advertisers.</li>
          <li>We don't ask for bank logins, card numbers or account numbers.</li>
        </ul>
      </Section>
      <Section title="4. How we use your data">
        <p className={pClass}>
          We use what you enter only to run the features you asked for: showing your balance, tracking
          goals, generating coaching tips, and awarding streaks and badges. Coaching tips are generated
          from your own numbers to help you, not to profile you.
        </p>
      </Section>
      <Section title="5. Children and families">
        <p className={pClass}>
          Pocmon is designed for students and, where accounts are set up by a parent or school, a guardian
          manages them. If you believe a child's data was entered without the right consent, contact us
          and we'll remove it.
        </p>
      </Section>
      <Section title="6. Your choices">
        <ul className={ulClass}>
          <li>You can view and edit your profile and finance data at any time inside the app.</li>
          <li>You can clear your data by signing out and clearing the app's storage in your browser.</li>
          <li>You can ask us to delete your account and associated data.</li>
        </ul>
      </Section>
      <Section title="7. Cookies & local storage">
        <p className={pClass}>
          Pocmon uses your browser's local storage to keep your finance data on your device. We ask for
          consent to any non-essential cookies before setting them.
        </p>
      </Section>
      <Section title="8. Changes to this policy">
        <p className={pClass}>
          If we change how we handle your data, we'll update this page and the "last updated" date above.
          Significant changes will be flagged in the app.
        </p>
      </Section>
      <Section title="9. Contact">
        <p className={pClass}>
          Questions about your privacy? Email{' '}
          <a href="mailto:privacy@pocmon.app" className={mailClass}>
            privacy@pocmon.app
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
          Pocmon is a tool to help students track spending, set savings goals, and build money habits. It
          is for guidance and education only. <b>Pocmon is not a bank, a payment service, or a licensed
          financial adviser</b>, and its coaching tips are not professional financial advice.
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
      <Section title="6. Plans & payment">
        <p className={pClass}>
          Pocmon may offer free and paid plans. If you buy a paid plan, the price and billing period are
          shown before you pay. You can cancel a subscription at any time; access continues until the end
          of the paid period.
        </p>
      </Section>
      <Section title="7. Availability">
        <p className={pClass}>
          We work to keep Pocmon running, but we can't promise it will always be available or error-free.
          Features may change or be removed as the app evolves.
        </p>
      </Section>
      <Section title="8. Limitation of liability">
        <p className={pClass}>
          Pocmon is provided "as is." To the extent allowed by law, we aren't liable for financial
          decisions you make, or for losses arising from using the app. Always use your own judgement
          with money.
        </p>
      </Section>
      <Section title="9. Ending your use">
        <p className={pClass}>
          You can stop using Pocmon and delete your account at any time. We may suspend accounts that break
          these terms.
        </p>
      </Section>
      <Section title="10. Changes">
        <p className={pClass}>
          We may update these terms as Pocmon grows. We'll change the "last updated" date and flag
          significant changes in the app. Continuing to use Pocmon means you accept the updated terms.
        </p>
      </Section>
      <Section title="11. Contact">
        <p className={pClass}>
          Questions about these terms? Email{' '}
          <a href="mailto:hello@pocmon.app" className={mailClass}>
            hello@pocmon.app
          </a>
          .
        </p>
      </Section>
    </>
  );
}
