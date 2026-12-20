import { Icon } from './ui/Icon';

interface HomePageProps {
  /** Open the sign-in form, in the given mode. */
  onStart: (mode: 'in' | 'up') => void;
  /** Open a legal page (Privacy Policy or Terms & Conditions). */
  onLegal: (page: 'privacy' | 'terms') => void;
}

interface Feature {
  icon: string;
  tint: string;
  problem: string;
  solution: string;
}

const FEATURES: Feature[] = [
  {
    icon: 'receipt_long',
    tint: 'bg-mint-cream text-ink-primary',
    problem: "Money disappears and you can't say where it went.",
    solution:
      'Log a spend or income in seconds. Pocmon sorts it by category and shows exactly where your money goes.',
  },
  {
    icon: 'savings',
    tint: 'bg-mint-sage text-ink-primary',
    problem: 'Saving feels impossible on a student budget.',
    solution:
      'Set a savings goal and Pocmon tells you exactly how much to put aside each day to reach it on time.',
  },
  {
    icon: 'speed',
    tint: 'bg-ink-secondary text-mint-cream',
    problem: "You only notice you've overspent when it's too late.",
    solution:
      "Set a monthly limit and get a nudge the moment you're drifting past it — before the month runs out.",
  },
  {
    icon: 'psychology',
    tint: 'bg-mint-cream text-ink-primary',
    problem: "Generic money advice never fits a student's life.",
    solution:
      'The Money Coach reads your actual numbers and gives tips that fit you — not a 40-year-old with a mortgage.',
  },
  {
    icon: 'emoji_events',
    tint: 'bg-mint-sage text-ink-primary',
    problem: 'Tracking money is boring, so you quit after a week.',
    solution:
      'Streaks, badges and a playful comic feel turn budgeting into something you actually come back to.',
  },
  {
    icon: 'public',
    tint: 'bg-ink-secondary text-mint-cream',
    problem: 'Studying abroad? Your app only speaks one currency.',
    solution:
      'Pick your country and Pocmon switches to your local currency everywhere — totals, goals and coaching included.',
  },
];

const STEPS = [
  { n: 1, bg: 'bg-surface-paper', title: 'Log what you spend', text: 'Add a spend or income with a tap. Pocmon files it by category automatically.' },
  { n: 2, bg: 'bg-mint-cream', title: 'Set a goal', text: "Name what you're saving for. Pocmon works out the daily pace to get you there." },
  { n: 3, bg: 'bg-mint-sage', title: 'Let the coach guide you', text: 'Get plain-English tips from your own numbers, and watch your streak grow.' },
];

/** Public landing / home page shown before sign-in and after logout. */
export function HomePage({ onStart, onLegal }: HomePageProps): JSX.Element {
  const wrap = 'mx-auto max-w-6xl px-page-margin-mobile lg:px-page-margin-web';

  return (
    <div className="min-h-screen bg-mint-cream text-ink-primary">
      {/* nav */}
      <header className="sticky top-0 z-40 bg-mint-cream border-b-2 border-ink-primary">
        <div className={`${wrap} h-[72px] flex items-center gap-gutter-xl`}>
          <a href="#top" className="flex items-center gap-gutter-sm">
            <span className="comic-badge w-9 h-9 bg-mint-sage text-ink-primary font-display text-title-md shadow-comic-sm -rotate-3">
              P
            </span>
            <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">Pocmon</span>
          </a>
          <nav className="hidden sm:flex items-center gap-gutter-lg ml-gutter-md font-label text-label-md text-ink-secondary">
            <a href="#features" className="press hover:text-ink-primary">Features</a>
            <a href="#how" className="press hover:text-ink-primary">How it works</a>
          </nav>
          <div className="ml-auto flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onStart('in')}
              className="press font-label text-label-lg text-ink-secondary hover:text-ink-primary px-gutter-md min-h-[44px]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onStart('up')}
              className="comic-btn comic-cta press px-gutter-xl py-gutter-sm text-label-lg min-h-[44px]"
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      {/* hero */}
      <section id="top" className={`${wrap} py-section`}>
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-section items-center">
          <div className="flex flex-col gap-gutter-lg">
            <p className="font-mono text-label-sm uppercase tracking-[0.06em] text-ink-secondary">
              Now new · <span className="text-ink-primary font-bold">Money that makes sense</span>
            </p>
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-balance">
              Money that finally makes sense.
            </h1>
            <p className="font-body text-body-lg text-ink-secondary max-w-md text-pretty">
              Track every rupee, hit real savings goals, and get coaching from your own spending —
              built for student life, not spreadsheets.
            </p>
            <div className="flex flex-wrap gap-gutter-md">
              <button
                type="button"
                onClick={() => onStart('up')}
                className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
              >
                <Icon name="rocket_launch" className="text-title-md" />
                Start for free
              </button>
              <a
                href="#features"
                className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
              >
                See how it helps
              </a>
            </div>
          </div>

          {/* coach mock */}
          <div className="rounded-lg border-2 border-ink-primary bg-ink-primary text-mint-cream p-gutter-xl shadow-comic">
            <div className="flex items-center justify-between mb-gutter-lg">
              <span className="font-display text-title-md text-surface-paper">Pocmon · Money Coach</span>
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink-primary bg-mint-sage text-ink-primary px-gutter-md py-[3px] font-mono text-label-sm">
                ● Ready
              </span>
            </div>
            <div className="rounded-md border-2 border-ink-primary bg-ink-secondary text-mint-cream px-gutter-lg py-gutter-md mb-gutter-md font-body text-body-sm">
              Where did my money go this week?
            </div>
            <div className="rounded-md border-2 border-ink-primary bg-mint-sage text-ink-primary px-gutter-lg py-gutter-md mb-gutter-md font-body text-body-sm">
              Food took 39% — your biggest slice. Trim two takeaways and you'd hit your savings goal 5
              days early.
              <span className="inline-block mt-gutter-sm rounded-full border-2 border-ink-primary bg-surface-paper px-gutter-sm py-[2px] font-mono text-label-sm">
                Based on your spending
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md border-2 border-ink-primary bg-ink-secondary text-mint-cream px-gutter-lg py-gutter-md">
              <span className="font-body text-body-sm opacity-80">Ask about your spending…</span>
              <span className="font-display text-label-lg text-mint-sage">Send</span>
            </div>
          </div>
        </div>
      </section>

      {/* testimonial */}
      <div className={`${wrap} pb-section`}>
        <div className="comic-card bg-mint-cream p-gutter-2xl">
          <p className="font-mono text-label-sm uppercase tracking-[0.04em] text-ink-secondary mb-gutter-md">
            What early students say
          </p>
          <blockquote className="font-display text-headline-md lg:text-headline-lg text-balance">
            "For the first time I actually know where my money goes — and I'm saving."
          </blockquote>
        </div>
      </div>

      {/* problems -> solutions */}
      <section id="features" className={`${wrap} py-section`}>
        <div className="max-w-xl mb-section flex flex-col gap-gutter-sm">
          <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-ink-primary">Features</p>
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">Every money headache, solved.</h2>
          <p className="font-body text-body-md text-ink-secondary">
            Each Pocmon feature starts with a real student problem — and answers it.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-gutter-xl">
          {FEATURES.map((f) => (
            <article key={f.problem} className="comic-card press p-gutter-xl flex flex-col gap-gutter-sm">
              <span className={`comic-badge w-11 h-11 mb-gutter-sm ${f.tint}`}>
                <Icon name={f.icon} className="text-title-md" />
              </span>
              <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-ink-secondary">Problem</p>
              <h3 className="font-display text-headline-sm">{f.problem}</h3>
              <p className="flex items-center gap-gutter-xs font-label text-label-md uppercase tracking-[0.04em] text-ink-primary">
                <Icon name="check_circle" className="text-title-md" />
                Pocmon's fix
              </p>
              <p className="font-body text-body-md text-ink-secondary">{f.solution}</p>
            </article>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className={`${wrap} py-section`}>
        <div className="max-w-xl mb-section flex flex-col gap-gutter-sm">
          <p className="font-mono text-label-sm uppercase tracking-[0.06em] font-bold text-ink-primary">How it works</p>
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">Up and running in a minute.</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-gutter-xl">
          {STEPS.map((s) => (
            <div key={s.n} className={`rounded-lg border-2 border-ink-primary shadow-comic p-gutter-xl ${s.bg}`}>
              <span className="comic-badge !rounded-full w-10 h-10 bg-ink-primary text-mint-cream font-display text-title-md mb-gutter-lg">
                {s.n}
              </span>
              <h3 className="font-display text-headline-sm mb-gutter-xs">{s.title}</h3>
              <p className="font-body text-body-md text-ink-secondary">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className={`${wrap} pb-section`}>
        <div className="rounded-lg border-2 border-ink-primary bg-ink-primary text-surface-paper shadow-comic p-section">
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg text-surface-paper max-w-xl mb-gutter-lg text-balance">
            Built for students, trusted by parents.
          </h2>
          <p className="font-body text-body-md text-mint-sage max-w-xl mb-gutter-xl text-pretty">
            Pocmon began with a simple question: what if managing money felt less like a chore and more
            like a game you want to win?
          </p>
          <div className="flex flex-wrap gap-gutter-md">
            <button
              type="button"
              onClick={() => onStart('up')}
              className="comic-btn press bg-surface-paper px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="person_add" className="text-title-md" />
              Create account
            </button>
            <button
              type="button"
              onClick={() => onStart('in')}
              className="comic-btn comic-cta press px-gutter-xl py-gutter-md text-label-lg min-h-[44px]"
            >
              <Icon name="login" className="text-title-md" />
              Sign in
            </button>
          </div>
        </div>
      </div>

      {/* footer */}
      <footer className="bg-ink-primary text-mint-sage border-t-2 border-ink-primary">
        <div className={`${wrap} py-section`}>
          <div className="flex flex-wrap items-center justify-between gap-gutter-lg">
            <div className="flex items-center gap-gutter-sm text-surface-paper">
              <span className="comic-badge w-9 h-9 bg-mint-sage text-ink-primary font-display text-title-md shadow-comic-sm -rotate-3">
                P
              </span>
              <span className="font-display text-headline-sm lowercase tracking-[-0.03em]">Pocmon</span>
            </div>
            <nav className="flex flex-wrap gap-gutter-xl font-label text-label-md">
              <a href="#features" className="press text-mint-cream hover:text-mint-sage">Features</a>
              <a href="#how" className="press text-mint-cream hover:text-mint-sage">How it works</a>
              <button type="button" onClick={() => onLegal('privacy')} className="press text-mint-cream hover:text-mint-sage">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onLegal('terms')} className="press text-mint-cream hover:text-mint-sage">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => onStart('in')} className="press text-mint-cream hover:text-mint-sage">
                Sign in
              </button>
            </nav>
          </div>
          <p className="mt-gutter-xl font-mono text-label-sm text-mint-sage/80">
            © 2026 Pocmon · A student money tracker · foge studio
          </p>
        </div>
      </footer>
    </div>
  );
}
