import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { isNative, useBackButton } from '../utils/native';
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
          Last updated: 1 January 2027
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

const PUBLIC_PAGES = { privacy: 'Privacy Policy', terms: 'Terms & Conditions', 'delete-account': 'Delete your account' };
type PublicKind = keyof typeof PUBLIC_PAGES;

/** The page that has its own web address at `path`. public/_redirects lists the same addresses. */
export function publicPageAt(path: string): PublicKind | null {
  const name = path.replace(/^\/|\/$/g, '');
  return Object.hasOwn(PUBLIC_PAGES, name) ? (name as PublicKind) : null;
}

/** A legal page opened over the app, so a half-filled form or the current tab is still there afterwards.
 *  On the website it has its own address; the Android app has no address bar. */
export function useLegalPage(): { page: LegalKind | null; open: (page: LegalKind) => void; close: () => void } {
  const [page, setPage] = useState<LegalKind | null>(null);
  useEffect(() => {
    if (isNative) return;
    const sync = (): void => {
      const at = publicPageAt(window.location.pathname);
      setPage(at === 'delete-account' ? null : at);
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  return {
    page,
    open: (next) => {
      // Going from one legal page to the other replaces it, so one step back always returns to the app.
      if (!isNative) window.history[page ? 'replaceState' : 'pushState'](null, '', `/${next}`);
      setPage(next);
    },
    close: () => (isNative ? setPage(null) : window.history.back()),
  };
}

/** A page opened by its own web address, for example from Google Play. */
export function PublicPage({ page }: { page: PublicKind }): JSX.Element {
  useEffect(() => {
    document.title = `${PUBLIC_PAGES[page]} | Pocmon`;
  }, [page]);
  // After a refresh, the browser's back button changes only the address, so load what is there.
  useEffect(() => {
    const reload = (): void => window.location.reload();
    window.addEventListener('popstate', reload);
    return () => window.removeEventListener('popstate', reload);
  }, []);
  const goHome = (): void => window.location.assign('/');

  if (page === 'delete-account') return <DeleteAccountPage onBack={goHome} />;
  return <LegalPage page={page} onBack={goHome} onNavigate={(next) => window.location.assign(`/${next}`)} />;
}

/** Google Play requires this page for apps with accounts. Keep it in step with section 11 of the policy. */
function DeleteAccountPage({ onBack }: { onBack: () => void }): JSX.Element {
  return (
    <PageShell onBack={onBack}>
      <div>
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg">Delete your Pocmon account</h1>
        <p className="font-body text-body-md text-ink-secondary mt-gutter-sm">
          For the Pocmon app and website, made by Foge Studio.
        </p>
      </div>

      <Section title="In the app or on the website">
        <ol className={`${ulClass} !list-decimal`}>
          <li>Open Pocmon and sign in.</li>
          <li>
            Open <b>Profile</b>. If you want to keep your entries, choose <b>Download my data</b> first.
          </li>
          <li>
            Choose <b>Delete account</b>, then confirm. If you use Google, choose your Google account again.
          </li>
        </ol>
        <p className={pClass}>Your data is deleted straight away. This cannot be undone.</p>
      </Section>

      <Section title="Without the app">
        <p className={pClass}>
          <b>If you sign in with Google,</b> email us from the address on that account. We will check that the
          request is yours, then delete the account within one month.
        </p>
        <a
          href="mailto:fogestudio.support@gmail.com?subject=Delete%20my%20Pocmon%20account"
          className="comic-btn comic-cta press self-start px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
        >
          Email a deletion request
        </a>
        <p className={pClass}>
          If the button does not open your email app, write to <b>fogestudio.support@gmail.com</b> with the subject
          “Delete my Pocmon account”.
        </p>
        <p className={pClass}>
          <b>If you sign in with an email and password,</b> your account is only on your phone or in your
          browser. We hold no copy, so we cannot delete it for you. Uninstall the app, or clear this site’s data
          in your browser. That removes every Pocmon email account there.
        </p>
      </Section>

      <Section title="What is deleted">
        <ul className={ulClass}>
          <li>Your name, email address, country and date of birth</li>
          <li>Your entries, notes, budget, savings targets and daily limits</li>
          <li>Your sign-in record, or the password hash of an email account</li>
        </ul>
      </Section>

      <Section title="What is kept, and for how long">
        <ul className={ulClass}>
          <li>
            Google states that it removes deleted sign-in records from its live and backup systems within 180
            days, and keeps logged IP addresses for a few weeks.
          </li>
          <li>We keep emails about your request for as long as needed to show how we handled it.</li>
          <li>We keep other data only if a law requires it or a legal claim depends on it.</li>
          <li>Files you downloaded stay where you saved them.</li>
        </ul>
        <p className={pClass}>
          The{' '}
          <a href="/privacy" className={mailClass}>
            Privacy Policy
          </a>{' '}
          explains this in full. Deleting your Pocmon account does not delete your Google account.
        </p>
      </Section>
    </PageShell>
  );
}

/** The header and layout of a public reading page, with a way back. */
export function PageShell({ onBack, children }: { onBack: () => void; children: ReactNode }): JSX.Element {
  useBackButton(onBack);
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

/** A table that stays readable on a phone: each row is a block, and `labels` name its other columns. */
function Records({ labels, rows }: { labels?: string[]; rows: ReactNode[][] }): JSX.Element {
  return (
    <dl className="rounded-lg border border-light-outline divide-y divide-light-outline font-body text-body-sm">
      {rows.map(([name, ...cells], i) => (
        <div key={i} className="p-gutter-md flex flex-col gap-gutter-xs">
          <dt className="font-bold">{name}</dt>
          {cells.map((cell, n) => (
            <dd key={n}>
              {labels && <span className="text-ink-secondary">{labels[n]}: </span>}
              {cell}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
}

function PrivacyBody(): JSX.Element {
  return (
    <>
      <p className={pClass}>
        Pocmon is a money tracker for students. This policy explains what personal data Pocmon
        handles, why, where it is kept, who can access it, and the choices you have.
      </p>

      <Section title="1. Summary">
        <ul className={ulClass}>
          <li>
            <b>You choose where your entries live.</b> With an email account, your profile and
            entries stay on your device, in your browser or in the Android app. With a Google
            account, they are also stored in the cloud so that they sync across devices.
          </li>
          <li>
            <b>We do not connect to your bank.</b> Pocmon never asks for bank logins or card
            details, and cannot move money.
          </li>
          <li>
            <b>We do not sell your data.</b> The Android app shows ads from Google on its main screens,
            except Profile. They are not based on you or on what you record, and are suitable for all ages. The
            website has no ads.
          </li>
          <li>
            <b>Money Coach runs in your browser.</b> Your questions are not sent to an AI service or
            to us.
          </li>
          <li>
            <b>Google is involved in three ways.</b> It provides Google sign-in, cloud storage, and the ads
            in the Android app. On
            the website, phone browsers and Safari also contact Google when you open the sign-in or
            Profile screen, even if you do not use a Google account (section 6).
          </li>
          <li>
            <b>You can download or delete your data</b> at any time from your Profile.
          </li>
          <li>
            <b>Pocmon is for people aged 13 and over.</b> If you are under 18, a parent or guardian must agree
            before you use it.
          </li>
        </ul>
        <p className={pClass}>
          This summary is for convenience. The full policy below applies.
        </p>
      </Section>

      <Section title="2. Who we are and what this policy covers">
        <p className={pClass}>
          Pocmon is made and operated by <b>G Kokila</b>, sole proprietor, trading as <b>Foge Studio</b>,
          No 7, Kurinji Street, Annamalai Nagar, Trichy - 620018, India (“Foge Studio”, “we”, “us”). We decide why and how the personal
          data described here is processed, except where this policy says that data stays only on
          your device or that another company is responsible for it.
        </p>
        <p className={pClass}>
          This policy covers the Pocmon website, the Pocmon Android app, and messages you send us
          about Pocmon. Where it says “your browser”, this also means the Android app on your phone,
          unless it says otherwise. It does not cover other websites that we link to, such as the
          Foge Studio website and Google Play, or browser extensions and other software that you
          install.
        </p>
      </Section>

      <Section title="3. Words used in this policy">
        <Records
          rows={[
            [
              "Personal data",
              "Information about a person who can be identified by it, alone or with other information.",
            ],
            [
              "Email account",
              "A Pocmon account made with an email address and password. It exists only in the browser or Android app where you made it.",
            ],
            [
              "Google account",
              "A Pocmon account that you open with Google sign-in. Its data is stored in the cloud and copied to each browser where you sign in.",
            ],
            [
              "Entries",
              "The money you record as received or spent, with its date, category and any note.",
            ],
            [
              "Plans",
              "Your monthly budget, savings goal, savings targets and daily spending limits.",
            ],
            [
              "Browser storage",
              "Space that your browser gives a website to keep information on your device. In the Android app, it is the app’s own private storage.",
            ],
            [
              "Firebase",
              "Google’s service for sign-in (Firebase Authentication) and cloud storage (Cloud Firestore).",
            ],
            [
              "Service provider",
              "A company that processes personal data for us. Some laws call this a “processor”.",
            ],
            [
              "Child",
              "A person under 18.",
            ],
          ]}
        />
      </Section>

      <Section title="4. The data we handle">
        <h3 className="font-display text-title-md mt-gutter-sm">4.1 Data you give</h3>
        <Records labels={["Email account", "Google account"]}
          rows={[
            [
              "Name",
              "Required. Kept in your browser.",
              "Received from Google. You can change it in Profile.",
            ],
            [
              "Email address",
              "Required. Kept in your browser. We do not verify it or send messages to it.",
              "Received from Google.",
            ],
            [
              "Password",
              "Only a salted, one-way hash is kept, in your browser. We never receive the password.",
              "Handled by Google. We never receive it.",
            ],
            [
              "Country",
              "Required at sign-up, to set your currency. You can clear it later.",
              "Optional. Added in Profile.",
            ],
            [
              "Date of birth",
              "Kept in your browser.",
              "Stored in the cloud.",
            ],
            [
              "Entries and plans",
              "Kept in your browser.",
              "Stored in the cloud, with a copy in your browser.",
            ],
          ]}
        />
        <p className={pClass}>
          Notes and savings-target names are free text. Please do not enter card numbers, account
          numbers, passwords, health information or details about other people.
        </p>
        <p className={pClass}>
          Pocmon does not ask for your location, contacts, camera, microphone or government identity
          numbers.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">4.2 Data we receive from Google when you sign in</h3>
        <p className={pClass}>
          Google gives us your name, email address, a unique account ID and the web address of your
          profile photo. Pocmon does not display the photo. We do not ask for access to your Gmail,
          Google Drive, contacts, calendar or payments.
        </p>
        <p className={pClass}>
          We use this Google data only to open, show and secure your account. We do not sell it, use
          it for advertising or use it to train artificial intelligence models. We share it only as
          described in section 6.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">4.3 Data created automatically</h3>
        <ul className={ulClass}>
          <li>
            <b>Account records:</b> the day you joined, whether you have finished the welcome, and
            which badges you have been shown.
          </li>
          <li>
            <b>Entry records:</b> an ID and the time each entry, target or daily limit was created.
            For Google accounts, also the time your cloud copy was last updated.
          </li>
          <li>
            <b>Sign-in records (Google accounts):</b> when the account was created and last used to
            sign in, and the IP address and browser type used. Google records these to prevent
            abuse.
          </li>
          <li>
            <b>Connection data:</b> any server that delivers part of the app receives your IP
            address, browser type and the time of the request. Section 6 names those involved.
          </li>
          <li>
            <b>Settings:</b> light or dark mode, and whether you have answered the storage and
            notification messages. These stay in your browser. So does a count of wrong passwords
            typed in a row for each email account, and the time when you can try again. It does not
            include the passwords or email addresses typed.
          </li>
        </ul>
        <p className={pClass}>
          <b>Ads (Android app only):</b> when the app shows an ad, Google receives your IP address,
          which can show your general area, an ID that Android gives the app for this purpose (the app set ID),
          technical details of your phone and app, whether you saw or tapped the ad, and any faults in the ad
          software. We removed the app’s access to your phone’s advertising ID. We never give the ad software
          your name, email address, entries or plans.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">4.4 Data worked out from your entries</h3>
        <p className={pClass}>
          Pocmon calculates your balance, spending by category, budget status, streaks, badges,
          alerts and Money Coach answers inside your browser. We do not receive these results. They
          are guidance only, and Pocmon makes no automated decision that has a legal or similarly
          significant effect on you.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">4.5 Data you send us</h3>
        <p className={pClass}>
          If you email us, we receive your email address, your message and anything you attach.
        </p>
      </Section>

      <Section title="5. Why we use data">
        <p className={pClass}>
          Where a law, such as the EU or UK General Data Protection Regulation (GDPR), requires a
          legal ground, we rely on the one shown. Where the law that applies to you requires consent
          instead, including a parent’s consent for a child, we rely on that consent.
        </p>
        <Records labels={["Data used", "Legal ground"]}
          rows={[
            [
              "Open your account and keep you signed in",
              "Name, email, account ID, sign-in records",
              "Performing our agreement with you",
            ],
            [
              "Save, show and sync your entries and plans",
              "Entries, plans, account ID",
              "Performing our agreement with you",
            ],
            [
              "Show the right currency",
              "Country",
              "Performing our agreement with you",
            ],
            [
              "Check that you are old enough to use Pocmon",
              "Date of birth",
              "Our legitimate interest in keeping Pocmon to the ages it is made for",
            ],
            [
              "Show your age on your Profile and a birthday greeting",
              "Date of birth",
              "Your consent",
            ],
            [
              "Show notifications on your device",
              "Notification permission, alerts worked out in your browser",
              "Your consent",
            ],
            [
              "Deliver the app, and prevent abuse and unauthorised access",
              "Connection data, sign-in records",
              "Our legitimate interest in a working, secure service",
            ],
            [
              "Show ads that are not personalised, count them and prevent ad fraud, in the Android app",
              "The ad data in section 4.3",
              "Our legitimate interest in paying for a free app",
            ],
            [
              "Answer your questions and requests",
              "Your email and message, and account data where needed",
              "Our legitimate interest in helping you, or a legal obligation",
            ],
            [
              "Meet legal duties and handle legal claims",
              "Only the data needed",
              "A legal obligation, or our legitimate interest in handling claims",
            ],
          ]}
        />
        <p className={pClass}>
          We ask for your date of birth before you first use Pocmon. If it shows that you are under 13, you cannot
          use Pocmon: we sign you out, delete the account if it has no entries, and keep a note on your device for
          one day so that the question cannot simply be answered again. The note does not hold your date of birth.
          Without a name, email address and date of birth we cannot open an account. We will ask you, or tell you, before using
          personal data for a new purpose that is not compatible with these.
        </p>
      </Section>

      <Section title="6. Who receives data">
        <p className={pClass}>
          We do not sell or rent personal data, or share it for personalised advertising. The following
          receive it, only for the reasons shown.
        </p>
        <Records labels={["What it receives", "Why"]}
          rows={[
            [
              "Google (Firebase Authentication)",
              "Google account name, email, account ID, photo address, sign-in times, IP address, browser type",
              "To sign you in and prevent abuse",
            ],
            [
              "Google (Cloud Firestore)",
              "Google account profile details, entries and plans, and connection data",
              "To store and sync your data",
            ],
            [
              "Google (sign-in components)",
              "IP address and browser type, and technical information about the Firebase software in use",
              "To prepare the Google sign-in window (see below)",
            ],
            [
              "Google (Android account services)",
              "The Google account that you choose, and technical information about the phone and app",
              "To show the account list and sign you in, in the Android app",
            ],
            [
              "Google (AdMob)",
              "The ad data in section 4.3, from the Android app only",
              "To show ads that are not personalised, count them and prevent ad fraud",
            ],
            [
              "Cloudflare (website hosting)",
              "IP address, browser type and request details of every visitor to the website",
              "To deliver the website",
            ],
            [
              "Google (Gmail)",
              "Emails you send us",
              "To run our mailbox",
            ],
            [
              "Foge Studio administrators",
              "Data of Google accounts, and emails you send us",
              "To run and secure the service, and to answer requests",
            ],
            [
              "Authorities, courts and advisers",
              "Only what is needed",
              "Where the law requires it, or to establish or defend legal claims",
            ],
            [
              "A new operator of Pocmon",
              "Data of Google accounts",
              "If Pocmon is transferred. We would tell you first.",
            ],
          ]}
        />
        <p className={pClass}>
          <b>When Pocmon contacts Google.</b> Opening the website does not contact Google unless you are
          signed in with a Google account. The Android app contacts Google to show an ad on the
          Overview, Transactions, Budgets, Calendar and Money Coach screens, whichever account you use. On the website, in phone browsers and in Safari, Pocmon
          loads Google’s sign-in components when you open the sign-in or Profile screen, including
          for people who use an email account, because those browsers can block a sign-in window
          that opens late. In other browsers, they load only when you choose a Google option. The
          profile and entries of an email account are never included in these requests.
        </p>
        <p className={pClass}>
          The Android app does not load these components. Its screens come from files inside the
          app, so opening it does not contact Cloudflare. It shows Android’s Google
          account list only when you choose a Google option. If you install the app from Google
          Play, Google also handles data about that download under its own Privacy Policy.
        </p>
        <p className={pClass}>
          Google generally acts as our service provider when it runs Firebase. For your own Google
          account, and for the sign-in pages it shows you, Google is responsible under its own{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className={mailClass}>Privacy
          Policy</a>. Google describes Firebase’s data handling in{' '}
          <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noreferrer" className={mailClass}>Privacy
          and Security in Firebase</a>.
        </p>
      </Section>

      <Section title="7. Where data is processed">
        <ul className={ulClass}>
          <li>
            <b>Email accounts:</b> your profile and entries stay on your device.
          </li>
          <li>
            <b>Google sign-in:</b> Firebase Authentication processes data only in the United States.
          </li>
          <li>
            <b>Google account profile, entries and plans:</b> Cloud Firestore stores them in
            Google data centres in the United States.
          </li>
          <li>
            <b>Connection data and support emails:</b> our providers may process them in the United
            States and other countries where they operate.
          </li>
        </ul>
        <p className={pClass}>
          These countries may have different data protection laws from yours. Google’s Firebase
          terms include standard contractual clauses for transfers that need them, and Google states
          that it is certified under the EU–US Data Privacy Framework. You can email us to ask about
          the safeguards that apply to your data.
        </p>
      </Section>

      <Section title="8. Browser storage and cookies">
        <p className={pClass}>
          Pocmon does not set cookies of its own. It uses browser storage, which it needs to work.
          It does not use storage to follow you on other sites. Google may set cookies on its own
          sites when you sign in.
        </p>
        <Records labels={["Accounts", "How long it stays"]}
          rows={[
            [
              "Account list: profile details and password hash",
              "Email",
              "Until you delete the account",
            ],
            [
              "Sign-in status",
              "Email",
              "Until you log out",
            ],
            [
              "Count of wrong passwords in a row, and when you can try again",
              "Email",
              "Until the next correct sign-in to that account, or until you delete it",
            ],
            [
              "A note that someone was refused for their age",
              "Both",
              "One day. It is then ignored, and replaced if it happens again",
            ],
            [
              "Entries and plans",
              "Both",
              "Email: until you delete them or the account. Google: until you log out, unless changes have not been uploaded",
            ],
            [
              "Copy used to merge changes that are not uploaded yet",
              "Google",
              "Removed with the entries above",
            ],
            [
              "Entries waiting to be copied to a Google account",
              "Email to Google",
              "Until copied, declined or cancelled. If interrupted, until the next Google sign-in or account deletion clears it",
            ],
            [
              "Badges you have been shown",
              "Both",
              "Email: until you delete the account. Google: removed with the entries above",
            ],
            [
              "Theme, and answers to the storage and notification messages",
              "Everyone",
              "Until you clear this site’s data",
            ],
            [
              "Whether the opening animation has played",
              "Everyone",
              "Until you close the tab",
            ],
            [
              "Firebase sign-in session, which includes your Google profile details",
              "Google",
              "Until you log out",
            ],
            [
              "Firebase technical record: software version and days of use",
              "Everyone",
              "Managed by Firebase, or until you clear this site’s data",
            ],
          ]}
        />
        <p className={pClass}>
          You can clear all of this in your browser settings. <b>For an email account, that
          permanently deletes your profile and entries, and we cannot restore them.</b> Your browser
          may also delete it. For example, Safari can remove this storage after seven days without a
          tap, click or key press on the site. Download a copy from Profile regularly.
        </p>
        <p className={pClass}>
          <b>In the Android app,</b> the same information is kept in the app’s private storage on
          your phone, with a second copy there so that recent changes are not lost when the app
          closes. Other apps cannot normally read it. Pocmon turns off Android’s backup for the app,
          so do not rely on a phone backup to keep your entries. Uninstalling the app, or clearing
          its data in Android settings, deletes everything it keeps on the phone. It does not delete
          the cloud data of a Google account.
        </p>
      </Section>

      <Section title="9. Notifications">
        <p className={pClass}>
          Notifications are off until you allow them. Your browser or the Android app creates them
          on your device, and we do not send them from a server. They do not show amounts,
          categories or notes. They can show the type of event, such as money spent or a streak, so
          other people who can see your screen may see that.
        </p>
        <p className={pClass}>
          Logging out closes notifications that are still showing. You can turn them off in your
          browser or device settings.
        </p>
      </Section>

      <Section title="10. How long data is kept">
        <Records
          rows={[
            [
              "Email account profile and entries",
              "In your browser until you delete the account or the browser’s site data is cleared",
            ],
            [
              "Google account profile, entries and plans",
              "Until you delete them or the account, or ask us to. We do not delete inactive accounts automatically.",
            ],
            [
              "Firebase sign-in record",
              "Until the account is deleted. Google states that it then removes the data from live and backup systems within 180 days.",
            ],
            [
              "IP addresses logged by Firebase Authentication",
              "Google states that it keeps them for a few weeks",
            ],
            [
              "Hosting connection logs",
              "As set by Cloudflare and our plan with it",
            ],
            [
              "Emails to us",
              "As long as needed to deal with your request and to keep a record of how we handled it",
            ],
          ]}
        />
        <p className={pClass}>
          We may keep specific data longer where a law requires it or a legal claim depends on it.
          We keep only what is needed for that reason.
        </p>
      </Section>

      <Section title="11. Deleting your data">
        <p className={pClass}>
          <b>In the app:</b> open Profile and choose <b>Delete account</b>. Deletion cannot be
          undone, so download a copy first if you want one.
        </p>
        <ul className={ulClass}>
          <li>
            <b>Email account:</b> this removes your profile, password hash, entries and plans from
            that browser. If you no longer know the password, clear this site’s data in the browser,
            or the app’s data in Android settings, instead. That removes every Pocmon email account
            there.
          </li>
          <li>
            <b>Google account:</b> Google asks you to choose your account again. Pocmon then deletes
            your cloud profile, entries and plans, the copy in that browser, and your Firebase
            sign-in record. If the last step fails, the app tells you how to finish it.
          </li>
        </ul>
        <p className={pClass}>
          <b>Without the app:</b> for a Google account, email us from the address on the account
          with the subject “Delete my Pocmon account”. We will check that the request is yours
          before we act on it. We cannot delete an email account for you, because we do not hold it.
        </p>
        <p className={pClass}>
          Please also note:
        </p>
        <ul className={ulClass}>
          <li>
            If you connected Google from an email account, the email account keeps its own copy.
            Delete both.
          </li>
          <li>
            If you stayed signed in on another device, or it held changes that were not uploaded,
            clear this site’s data there, or uninstall the Android app.
          </li>
          <li>
            Files you have downloaded stay where you saved them until you delete them.
          </li>
          <li>
            Deleting your Pocmon account does not delete your account with Google.
          </li>
        </ul>
        <p className={pClass}>
          <b>Logging out is not deletion.</b> Logging out of an email account leaves its data in the
          browser. Logging out of a Google account removes that browser’s copy, unless it holds
          changes that were not uploaded, and leaves the cloud data in place.
        </p>
      </Section>

      <Section title="12. Security">
        <p className={pClass}>
          We use measures suited to the data that we handle:
        </p>
        <ul className={ulClass}>
          <li>
            <b>In transit and at rest:</b> data travels between your browser and Firebase over
            HTTPS. Google states that Firebase Authentication and Cloud Firestore encrypt stored
            data.
          </li>
          <li>
            <b>Access rules:</b> our database rules allow each signed-in Google account to read and
            change only its own data. Foge Studio administrators can also access it, for the reasons
            in section 6.
          </li>
          <li>
            <b>Passwords:</b> for email accounts, Pocmon keeps a hash made with PBKDF2-SHA-256, a
            random salt and 600,000 iterations. After every fifth wrong password in a row, you must
            wait before trying again.
          </li>
        </ul>
        <p className={pClass}>
          <b>Limits you should know about.</b> Pocmon does not encrypt the data that it keeps in
          your browser. The password on an email account does not stop someone who can use that
          browser from reading your entries. Browser extensions that you allow on this site may also
          be able to read them. Downloaded data files and analytics pictures are not encrypted
          either.
        </p>
        <p className={pClass}>
          Do not use an email account on a shared device. Lock your device, choose a password you
          use nowhere else, and log out when you finish on a device that is not yours.
        </p>
        <p className={pClass}>
          No system is completely secure. If a breach affects your personal data, we will notify you
          and the relevant authorities as the law requires. To report a security problem, email us
          at the address in section 17.
        </p>
      </Section>

      <Section title="13. Your choices and rights">
        <Records
          rows={[
            [
              "See your data",
              "Open Pocmon. Your details are in Profile.",
            ],
            [
              "Get a copy",
              <>Profile, then <b>Download my data</b>. The file (JSON) holds your profile, entries and plans. It leaves out your password hash.</>,
            ],
            [
              "Restore a copy",
              <>Profile, then <b>Restore a copy</b>. Pocmon reads the file on your device and adds the entries and plans that are missing. For a Google account, they are then stored in the cloud.</>,
            ],
            [
              "Correct your data",
              "Edit your entries, plans and details in the app.",
            ],
            [
              "Correct a date of birth",
              "It is locked once saved. For a Google account, email us. For an email account, we do not hold it, so you would need to delete the account and make a new one.",
            ],
            [
              "Remove your country",
              "Clear it in Profile.",
            ],
            [
              "Delete your data",
              "See section 11.",
            ],
            [
              "Withdraw consent",
              "Remove the optional detail, turn off notifications, or delete your account. This does not affect earlier use.",
            ],
          ]}
        />
        <p className={pClass}>
          Depending on where you live, you may also have the right to:
        </p>
        <ul className={ulClass}>
          <li>
            ask whether we process your data, and for a summary of it and of who has received it;
          </li>
          <li>
            object to a use of your data, or ask us to restrict it;
          </li>
          <li>
            receive your data in a portable format;
          </li>
          <li>
            nominate someone to exercise your rights if you die or become unable to; and
          </li>
          <li>
            complain to a data protection authority.
          </li>
        </ul>
        <p className={pClass}>
          To use any right, email us. We may ask for information to confirm who you are, and will
          use it only for that. We do not charge for reasonable requests, and we will not treat you
          worse for making one. We reply within one month, unless the law sets a shorter time or
          allows a longer one. If we cannot do what you ask, we will explain why.
        </p>
        <p className={pClass}>
          For an email account, we can explain how to use these controls, but we cannot see, change
          or restore data that exists only in your browser.
        </p>
      </Section>

      <Section title="14. Children and students under 18">
        <p className={pClass}>
          Pocmon is made for students, and some of them are under 18. In this section, “parent”
          includes a lawful guardian.
        </p>
        <p className={pClass}>
          Pocmon is not for children under 13. If we learn that someone under 13 has a Google account in Pocmon,
          we will delete it.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">14.1 Parental consent</h3>
        <p className={pClass}>
          If you are under 18, a parent must read this policy and agree to it before you make an
          account or continue with Google. Please read it together. The parent should understand:
        </p>
        <ul className={ulClass}>
          <li>
            what data Pocmon handles (section 4) and why (section 5);
          </li>
          <li>
            that a Google account’s data is stored in the cloud, and an email account’s data stays
            in the browser (sections 6 to 8);
          </li>
          <li>
            that we ask for a date of birth, to check that the person is 13 or older; and
          </li>
          <li>
            how to withdraw consent and delete the data (section 14.4).
          </li>
        </ul>
        <p className={pClass}>
          The sign-up form asks the person signing up to confirm that a parent has read this policy
          and agrees. If someone continues with Google from the sign-in form, a message there asks
          anyone under 18 to ask their parent first.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">14.2 How consent is verified</h3>
        <p className={pClass}>
          <b>At sign-up.</b> We rely on the confirmation described above, and on the date of birth that the
          person gives. We do not currently check either of them, or the identity of the parent, in another way.
        </p>
        <p className={pClass}>
          <b>When a parent contacts us, or we have reason to doubt that consent was given.</b> For a
          Google account, we take reasonable steps to check that the person is an adult and is the
          child’s parent. We may ask them to:
        </p>
        <ul className={ulClass}>
          <li>
            write from, or confirm the request through, the email address on the child’s account;
            and
          </li>
          <li>
            give the least information needed to show their age, identity and relationship to the
            child.
          </li>
        </ul>
        <p className={pClass}>
          Please do not email identity documents unless we ask, and never send passwords or full
          identity numbers. We use this information only for the check, and delete it when the check
          is finished. We keep a short record of the request, the result and the date.
        </p>
        <p className={pClass}>
          If we cannot confirm consent for a Google account, we may ask for the account to be
          deleted, or delete it ourselves. We will try to tell the account holder first.
        </p>
        <p className={pClass}>
          <b>When the law requires verifiable consent.</b> Indian law will require verifiable
          consent from a parent before a child’s personal data is processed. Before that requirement
          applies to us, we will add a verification step for children’s accounts and update this
          policy. The law allows a parent’s age and identity to be checked using reliable details
          that we already hold, details that the parent chooses to provide, or a token from an
          authorised body, such as a digital locker service. We will also ask for verified consent
          for existing children’s accounts where the law requires it.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">14.3 Limits on using children’s data</h3>
        <p className={pClass}>
          Everyone who uses the Android app, whatever their age, gets the ads that Google allows for
          children: rated for all ages, and not based on the person, their entries or what they do elsewhere.
          We do not track children across other apps or sites, or build profiles of them for marketing.
        </p>
        <h3 className="font-display text-title-md mt-gutter-sm">14.4 What a parent can do</h3>
        <p className={pClass}>
          For a child’s Google account, a parent can email us (section 17) to:
        </p>
        <ul className={ulClass}>
          <li>
            ask what data we hold about the child, and get a copy;
          </li>
          <li>
            have wrong data corrected;
          </li>
          <li>
            withdraw consent, which means that we delete the account and its data; or
          </li>
          <li>
            raise a concern or grievance.
          </li>
        </ul>
        <p className={pClass}>
          We will check the request first, as described in section 14.2. Withdrawing consent does
          not affect earlier use of the data.
        </p>
        <p className={pClass}>
          For a child’s email account, we hold no profile or entries. The parent can view, download
          or delete them with the child, in the browser where the account was made.
        </p>
        <p className={pClass}>
          If we learn that a child’s data was given to us without the consent that the law requires,
          we will delete it.
        </p>
      </Section>

      <Section title="15. Regional information">
        <p className={pClass}>
          <b>India.</b> We handle personal data under the Information Technology Act, 2000 and its
          rules, and under the Digital Personal Data Protection Act, 2023 and its rules as their
          provisions come into force. You can contact our Grievance Officer (section 17). Once the
          relevant provisions are in force, you can also complain to the Data Protection Board of
          India after using our grievance process.
        </p>
        <p className={pClass}>
          <b>European Economic Area, United Kingdom and Switzerland.</b> Foge Studio is the
          controller of the personal data that it processes. Section 5 gives our legal grounds. You
          have rights of access, correction, deletion, restriction, objection and portability, and
          can withdraw consent. You can complain to the authority where you live or work.
        </p>
        <p className={pClass}>
          <b>United States.</b> We do not sell personal information, or share it for cross-context
          behavioural advertising. Pocmon is not directed to children under 13, and they must not make an
          account.
        </p>
      </Section>

      <Section title="16. Changes to this policy">
        <p className={pClass}>
          We will update this policy when the way Pocmon handles data changes, and will change the
          date at the top. If a change significantly affects you, we will show a notice in the app
          before it takes effect, and will ask for consent again where the law requires it. You can
          email us for an earlier version.
        </p>
      </Section>

      <Section title="17. Contact and grievances">
        <p className={pClass}>
          <b>Privacy questions and requests</b><br />Foge Studio<br />No 7, Kurinji Street,
          Annamalai Nagar, Trichy -
          620018<br /><a href="mailto:fogestudio.support@gmail.com" className={mailClass}>fogestudio.support@gmail.com</a>
        </p>
        <p className={pClass}>
          <b>Grievance Officer</b><br />G Kokila, owner of
          Foge Studio<br /><a href="mailto:fogestudio.support@gmail.com" className={mailClass}>fogestudio.support@gmail.com</a>
        </p>
        <p className={pClass}>
          Please describe your concern, and say whether you use an email account or a Google
          account. Do not send us your password. The Grievance Officer will resolve a grievance as
          quickly as possible, and within one month of receiving it.
        </p>
      </Section>
    </>
  );
}

function TermsBody({ onNavigate }: { onNavigate: (page: LegalKind) => void }): JSX.Element {
  const privacyPolicy = (
    <button type="button" onClick={() => onNavigate('privacy')} className="font-bold underline">
      Privacy Policy
    </button>
  );
  return (
    <>
      <Section title="1. Who we are">
        <p className={pClass}>
          Pocmon is run by <b>G Kokila</b>, sole proprietor, trading as <b>Foge Studio</b>, No 7, Kurinji
          Street, Annamalai Nagar, Trichy - 620018, India (“we”, “us”). These terms cover the Pocmon website
          and Android app. By creating an account or using Pocmon, you agree to them.
        </p>
      </Section>
      <Section title="2. Who can use Pocmon">
        <p className={pClass}>
          <b>You must be 13 or older.</b> We ask for your date of birth before you start. If you are under 18, your parent or guardian must read these terms and
          the {privacyPolicy}, and agree to both for you, before you use Pocmon. They can email us at any time
          to withdraw.
        </p>
      </Section>
      <Section title="3. What Pocmon does">
        <p className={pClass}>
          Pocmon helps you record money, set a budget and plan savings.{' '}
          <b>It is not a bank, a payment service or a licensed financial adviser</b>, and it cannot move money.
          Money Coach works out its answers from what you enter. They are general guidance, not professional
          advice.
        </p>
      </Section>
      <Section title="4. Your account">
        <p className={pClass}>
          Give accurate details, keep your sign-in details private, and tell us if someone else uses your Google
          account in Pocmon.
        </p>
        <p className={pClass}>
          <b>
            An email account exists only on the device where you made it. We hold no copy, so we cannot reset its
            password or recover its entries.
          </b>{' '}
          Download a copy from Profile regularly.
        </p>
      </Section>
      <Section title="5. Your entries">
        <p className={pClass}>
          What you enter stays yours. You allow us to store and process it only to run Pocmon for you, as
          the {privacyPolicy} explains. You are responsible for its accuracy.
        </p>
      </Section>
      <Section title="6. Fair use">
        <p className={pClass}>
          Do not break the law with Pocmon, try to reach other people’s data, disrupt the service, or copy or
          resell the app. This does not limit anything that the law allows you to do.
        </p>
      </Section>
      <Section title="7. Our app">
        <p className={pClass}>
          We own Pocmon, its name, logo and design, except for parts that belong to others. You may use it for
          personal purposes, free of charge. If you send us an idea, we may use it without payment.
        </p>
      </Section>
      <Section title="8. Ads and other companies">
        <p className={pClass}>
          The Android app shows ads from Google. We do not recommend what they advertise, and a purchase from an
          advertiser is between you and them. Google sign-in and Google Play have their own terms.
        </p>
      </Section>
      <Section title="9. Changes and availability">
        <p className={pClass}>
          We work to keep Pocmon running, but cannot promise that it will always be available or free of errors.
          If we close it, we will give reasonable notice where we can, so that you can download your data.
        </p>
      </Section>
      <Section title="10. Ending use">
        <p className={pClass}>
          You can delete your account at any time in Profile. We may suspend or close a Google account that
          seriously breaks these terms, or where the law requires it. Where we can, we will tell you why, and let
          you ask us to look again.
        </p>
      </Section>
      <Section title="11. Our responsibility">
        <p className={pClass}>
          Pocmon is provided “as is”. As far as the law allows, we are not responsible for financial decisions
          that you make, for entries lost from your device, or for losses that we could not reasonably have
          expected.
        </p>
        <p className={pClass}>
          Nothing in these terms removes a right or a responsibility that the law does not allow us to remove,
          including your rights as a consumer.
        </p>
      </Section>
      <Section title="12. Complaints and law">
        <p className={pClass}>
          If you have a complaint, please email us first. We will try to settle it within one month. Indian law
          applies, and the courts at Tiruchirappalli, Tamil Nadu, have jurisdiction. This does not stop you from going to a
          consumer forum, or using rights that the law gives you where you live.
        </p>
      </Section>
      <Section title="13. Changes to these terms">
        <p className={pClass}>
          We will change the date at the top. If a change matters to you, we will show a notice in the app before
          it applies. If you do not agree, you can stop using Pocmon and delete your account.
        </p>
      </Section>
      <Section title="14. If part of these terms cannot be enforced">
        <p className={pClass}>The other parts still apply.</p>
      </Section>
      <Section title="15. Contact">
        <p className={pClass}>
          Foge Studio, at the address in section 1, or{' '}
          <a href="mailto:fogestudio.support@gmail.com" className={mailClass}>
            fogestudio.support@gmail.com
          </a>
          . The Grievance Officer is G Kokila.
        </p>
      </Section>
    </>
  );
}
