import { Icon } from './ui/Icon';
import { BrandLogo } from './BrandLogo';

interface HomePageProps {
  /** Open the sign-in form, in the given mode. */
  onStart: (mode: 'in' | 'up') => void;
  /** Open a legal page (Privacy Policy or Terms & Conditions). */
  onLegal: (page: 'privacy' | 'terms') => void;
}

interface Feature {
  icon: string;
  problem: string;
  solution: string;
}

const FEATURES: Feature[] = [
  {
    icon: 'receipt_long',
    problem: "Money disappears and you can't say where it went.",
    solution:
      'Log a spend or income in seconds. Pocmon sorts it by category and shows exactly where your money goes.',
  },
  {
    icon: 'savings',
    problem: 'Saving feels impossible on a student budget.',
    solution:
      'Set a savings goal and Pocmon tells you exactly how much to put aside each day to reach it on time.',
  },
  {
    icon: 'speed',
    problem: "You only notice you've overspent when it's too late.",
    solution:
      "Set a monthly limit and get a nudge the moment you're drifting past it — before the month runs out.",
  },
  {
    icon: 'psychology',
    problem: "Generic money advice never fits a student's life.",
    solution:
      'The Money Coach reads your actual numbers and gives tips that fit you — not a 40-year-old with a mortgage.',
  },
  {
    icon: 'emoji_events',
    problem: 'Tracking money is boring, so you quit after a week.',
    solution:
      'Streaks, badges and a playful comic feel turn budgeting into something you actually come back to.',
  },
  {
    icon: 'public',
    problem: 'Studying abroad? Your app only speaks one currency.',
    solution:
      'Pick your country and Pocmon switches to your local currency everywhere — totals, goals and coaching included.',
  },
];

const STEPS = [
  { n: 1, title: 'Log what you spend', text: 'Add a spend or income with a tap. Pocmon files it by category automatically.' },
  { n: 2, title: 'Set a goal', text: "Name what you're saving for. Pocmon works out the daily pace to get you there." },
  { n: 3, title: 'Let the coach guide you', text: 'Get plain-English tips from your own numbers, and watch your streak grow.' },
];

/** Public landing / home page shown before sign-in and after logout. */
export function HomePage({ onStart, onLegal }: HomePageProps): JSX.Element {
  const wrap = 'mx-auto max-w-6xl px-page-margin-mobile lg:px-page-margin-web';

  return (
    <div className="landing-shell min-h-screen bg-light-surface text-light-on-surface">
      <div aria-hidden="true" className="landing-atmosphere">
        <div className="aura-orb-primary absolute -top-24 left-[48%] h-96 w-96 rounded-full opacity-70" />
        <div className="aura-orb-tangent absolute bottom-32 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full opacity-60" />
      </div>
      <header className="landing-site-header sticky top-0 z-40 border-b border-light-outline">
        <div className={`${wrap} h-[72px] flex items-center gap-gutter-xl`}>
          <a href="#top" aria-label="Pocmon home" className="flex items-center">
            <BrandLogo />
          </a>
          <nav className="hidden sm:flex items-center gap-gutter-lg ml-gutter-md font-label text-label-md text-light-on-surface-variant">
            <a href="#features" className="press landing-link">Features</a>
            <a href="#how" className="press landing-link">How it works</a>
          </nav>
          <div className="ml-auto flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onStart('in')}
              className="press landing-link font-label text-label-lg px-gutter-md min-h-[44px]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onStart('up')}
              className="landing-primary-button press px-gutter-xl py-gutter-sm text-label-lg min-h-[44px]"
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      {/* hero */}
      <section id="top" className={`landing-hero relative z-10 ${wrap} py-section`}>
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-section items-center">
          <div className="flex flex-col gap-gutter-lg">
            <p className="font-mono text-label-sm uppercase tracking-[0.06em] text-light-on-surface-variant">
              Now new · <span className="text-light-on-surface font-bold">Money that makes sense</span>
            </p>
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-balance">
              Money that finally makes sense.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-md text-pretty">
              Track every rupee, hit real savings goals, and get coaching from your own spending —
              built for student life, not spreadsheets.
            </p>
            <div className="flex flex-wrap gap-gutter-md">
              <button
                type="button"
                onClick={() => onStart('up')}
                className="landing-primary-button press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
              >
                <Icon name="rocket_launch" className="text-title-md" />
                Start for free
              </button>
              <a
                href="#features"
                className="landing-secondary-button press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
              >
                See how it helps
              </a>
            </div>
          </div>

          {/* coach mock */}
          <div className="landing-coach-card rounded-xl border border-light-outline bg-light-surface/65 p-gutter-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-gutter-lg">
              <span className="font-display text-title-md text-light-on-surface">Pocmon · Money Coach</span>
              <span className="landing-ready inline-flex items-center gap-1 rounded-full border border-light-outline bg-light-surface-variant px-gutter-md py-[3px] font-mono text-label-sm text-light-on-surface-variant">
                <span aria-hidden="true" className="landing-ready-dot" /> Ready
              </span>
            </div>
            <div className="landing-coach-prompt rounded-lg border border-light-outline bg-light-surface/70 px-gutter-lg py-gutter-md mb-gutter-md font-body text-body-sm">
              Where did my money go this week?
            </div>
            <div className="landing-coach-reply rounded-lg border border-light-outline bg-light-surface-variant/80 px-gutter-lg py-gutter-md mb-gutter-md font-body text-body-sm">
              Food took 39% — your biggest slice. Trim two takeaways and you'd hit your savings goal 5
              days early.
              <span className="inline-block mt-gutter-sm rounded-full border border-light-outline bg-light-surface/80 px-gutter-sm py-[2px] font-mono text-label-sm">
                Based on your spending
              </span>
            </div>
            <div className="landing-coach-input flex items-center justify-between rounded-lg border border-light-outline bg-light-surface/70 px-gutter-lg py-gutter-md">
              <span className="font-body text-body-sm opacity-80">Ask about your spending…</span>
              <span className="font-display text-label-lg text-light-primary">Send</span>
            </div>
          </div>
        </div>
      </section>

      {/* testimonial */}
      <div className={`relative z-10 ${wrap} pb-section`}>
        <div className="landing-glass-card p-gutter-2xl">
          <p className="font-mono text-label-sm uppercase tracking-[0.04em] text-light-on-surface-variant mb-gutter-md">
            What early students say
          </p>
          <blockquote className="font-display text-headline-md lg:text-headline-lg text-balance">
            "For the first time I actually know where my money goes — and I'm saving."
          </blockquote>
        </div>
      </div>

      {/* problems -> solutions */}
      <section id="features" className={`relative z-10 ${wrap} py-section`}>
        <div className="max-w-xl mb-section flex flex-col gap-gutter-sm">
          <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-light-on-surface">Features</p>
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">Every money headache, solved.</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Each Pocmon feature starts with a real student problem — and answers it.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-gutter-xl">
          {FEATURES.map((f) => (
            <article key={f.problem} className="landing-glass-card press p-gutter-xl flex flex-col gap-gutter-sm">
              <span className="landing-icon-badge mb-gutter-sm">
                <Icon name={f.icon} className="text-title-md" />
              </span>
              <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-light-on-surface-variant">Problem</p>
              <h3 className="font-display text-headline-sm">{f.problem}</h3>
              <p className="flex items-center gap-gutter-xs font-label text-label-md uppercase tracking-[0.04em] text-light-on-surface">
                <Icon name="check_circle" className="text-title-md" />
                Pocmon's fix
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">{f.solution}</p>
            </article>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className={`relative z-10 ${wrap} py-section`}>
        <div className="max-w-xl mb-section flex flex-col gap-gutter-sm">
          <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-light-on-surface">How it works</p>
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">Up and running in a minute.</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-gutter-xl">
          {STEPS.map((s) => (
            <div key={s.n} className="landing-step-card p-gutter-xl">
              <span className="landing-step-number mb-gutter-lg">
                {s.n}
              </span>
              <h3 className="font-display text-headline-sm mb-gutter-xs">{s.title}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className={`relative z-10 ${wrap} pb-section`}>
        <div className="landing-cta-panel p-section">
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg text-light-on-surface max-w-xl mb-gutter-lg text-balance">
            Built for students, trusted by parents.
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-xl mb-gutter-xl text-pretty">
            Pocmon began with a simple question: what if managing money felt less like a chore and more
            like a game you want to win?
          </p>
          <div className="flex flex-wrap gap-gutter-md">
            <button
              type="button"
              onClick={() => onStart('up')}
              className="landing-secondary-button press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="person_add" className="text-title-md" />
              Create account
            </button>
            <button
              type="button"
              onClick={() => onStart('in')}
              className="landing-primary-button press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="login" className="text-title-md" />
              Sign in
            </button>
          </div>
        </div>
      </div>

      {/* footer */}
      <footer className="landing-footer relative z-10 border-t border-light-outline">
        <div className={`${wrap} py-section`}>
          <div className="flex flex-wrap items-center justify-between gap-gutter-lg">
            <BrandLogo />
            <nav className="flex flex-wrap gap-gutter-xl font-label text-label-md">
              <a href="#features" className="press landing-link">Features</a>
              <a href="#how" className="press landing-link">How it works</a>
              <button type="button" onClick={() => onLegal('privacy')} className="press landing-link">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onLegal('terms')} className="press landing-link">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => onStart('in')} className="press landing-link">
                Sign in
              </button>
            </nav>
          </div>
          <p className="mt-gutter-xl font-mono text-label-sm text-light-on-surface-variant">
            © 2026 Pocmon · A student money tracker · foge studio
          </p>
        </div>
      </footer>
    </div>
  );
}
