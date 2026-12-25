import { useRef, useState } from 'react';
import { useLandingMotion } from '../hooks/useLandingMotion';
import { Dither } from './ui/Dither';
import { Icon } from './ui/Icon';

/** The app's Google Play listing. The button stays hidden until this is set. */
const PLAY_STORE_URL = '';

interface HomePageProps {
  /** Open the sign-in form, in the given mode. */
  onStart: (mode: 'in' | 'up') => void;
  /** Open a legal page (Privacy Policy or Terms & Conditions). */
  onLegal: (page: 'privacy' | 'terms') => void;
  /** Open the guide to adding Pocmon to an iPhone. */
  onIphone: () => void;
}

function PlayStoreLink(): JSX.Element | null {
  if (!PLAY_STORE_URL) return null;
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="landing-button landing-button-outline">
      <Icon name="phone" className="landing-icon" />
      Get it on Google Play
    </a>
  );
}

const STATEMENT = [
  { day: 1, icon: 'purse', entry: 'Pocket money', amount: '+6,000', left: '6,000' },
  { day: 3, icon: 'bus', entry: 'Bus pass', amount: '−450', left: '5,550' },
  { day: 7, icon: 'notebook', entry: 'Lab notebooks', amount: '−320', left: '5,230' },
  { day: 9, icon: 'briefcase', entry: 'Tutoring shifts', amount: '+1,500', left: '6,730' },
  { day: 14, icon: 'ticket', entry: 'Film with friends', amount: '−480', left: '6,250' },
  { day: 18, icon: 'bowl', entry: 'Mess top-up', amount: '−1,150', left: '5,100' },
] as const;

const FEATURES = [
  {
    icon: 'bulb',
    title: 'Advice from your own entries',
    text: 'Tap a question in Money Coach to see where the week went. It answers from what you logged, so you won’t hear about mortgages.',
  },
  {
    icon: 'calendar',
    title: 'Credit for the days you spend nothing',
    text: 'Pocmon counts your days in a row without spending, and marks the longer runs with a badge.',
  },
  {
    icon: 'exchange',
    title: 'Your currency, wherever you study',
    text: 'Choose your country when you sign up. Totals, goals and advice all switch to the money in your pocket.',
  },
] as const;

// Spending from STATEMENT as a running total, drawn as a monotone curve so it never dips.
const SPEND_CURVE =
  'M10 290C26.7 279.2 43.3 265.2 60 257.7C82.2 247.7 104.5 241.8 126.7 234.7C165.6 222.3 204.4 218.8 243.3 200.2C265.5 189.6 287.8 145.1 310 117.5';

// Dither field for the area under the curve: dense near the line, thinning to the axis.
const CHART_FIELD = 'float field(vec2 uv, float t) { return 0.12 + 0.75 * uv.y; }';

function SpendingChart(): JSX.Element {
  return (
    <figure className="landing-chart">
      <div className="landing-chart-area">
        <div data-chart="area" className="absolute inset-0">
          <Dither shader={CHART_FIELD} colors="#0a5cff" matrix={4} dotSize={2} intensity={1} speed={0} />
        </div>
      </div>
      <svg
        role="img"
        aria-label="In the example month, spending reaches 2,400 rupees on 18 November, 80 percent of a 3,000 rupee limit. That leaves 600 rupees for the last 12 days."
        viewBox="9 0 502 326"
        fontSize="17"
      >
        <defs>
          <clipPath id="landing-spend-area" clipPathUnits="objectBoundingBox">
            <path transform={`scale(${1 / 502} ${1 / 326}) translate(-9 0)`} d={`${SPEND_CURVE}V290H10Z`} />
          </clipPath>
        </defs>
        <path d="M10 290H510M10 74.4H510" stroke="#0a1b45" strokeWidth="1.5" />
        <path data-chart="curve" d={SPEND_CURVE} pathLength={1} strokeDasharray="1 1" fill="none" stroke="#0a5cff" strokeWidth="3.5" strokeLinecap="round" />
        <line data-chart="rest" x1="310" y1="117.5" x2="510" y2="74.4" stroke="#0a5cff" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
        <circle data-chart="dot" cx="310" cy="117.5" r="7.5" fill="#0a5cff" />
        <text x="10" y="60" fill="#0a1b45">Your limit, ₹3,000</text>
        <text x="292" y="123" textAnchor="end" fill="#003baf" fontWeight="600" data-chart="spent">
          <tspan data-chart="amount">₹2,400</tspan> spent, <tspan data-chart="percent">80%</tspan>
        </text>
        <text data-chart="rest-label" x="510" y="128" textAnchor="end" fill="#0a1b45" fontWeight="600">₹600 for 12 days</text>
        <text x="10" y="315" fill="#46557f">1 Nov</text>
        <text x="310" y="315" textAnchor="middle" fill="#46557f">18 Nov</text>
        <text x="510" y="315" textAnchor="end" fill="#46557f">30 Nov</text>
      </svg>
    </figure>
  );
}

function SavingsCalculator(): JSX.Element {
  const [amount, setAmount] = useState(4500);
  const [weeks, setWeeks] = useState(8);
  const days = weeks * 7;
  const rupees = (value: number): string => `₹${value.toLocaleString('en-IN')}`;

  return (
    <section id="saving" className="landing-saving">
      <div className="landing-wrap landing-split landing-saving-inner">
        <div>
          <h2 className="landing-h2">Saving for something? Try it here.</h2>
          <p>
            A trip home, a better laptop, a deposit on a room. Tell Pocmon the amount and the date, and it
            works out the daily figure, then keeps it up to date.
          </p>
          <div className="landing-field">
            <label htmlFor="landing-amount">It costs</label>
            <output htmlFor="landing-amount">{rupees(amount)}</output>
            <input
              id="landing-amount"
              type="range"
              min={1000}
              max={60000}
              step={500}
              value={amount}
              aria-valuetext={rupees(amount)}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </div>
          <div className="landing-field">
            <label htmlFor="landing-weeks">I need it in</label>
            <output htmlFor="landing-weeks">{weeks} weeks</output>
            <input
              id="landing-weeks"
              type="range"
              min={2}
              max={52}
              value={weeks}
              aria-valuetext={`${weeks} weeks`}
              onChange={(e) => setWeeks(Number(e.target.value))}
            />
          </div>
        </div>
        <p className="landing-daily" aria-live="polite">
          <span>Put aside</span>
          <strong>{rupees(Math.ceil(amount / days))}</strong>
          <span>a day, for {days} days.</span>
        </p>
      </div>
    </section>
  );
}

/** Public landing / home page shown before sign-in and after logout. */
export function HomePage({ onStart, onLegal, onIphone }: HomePageProps): JSX.Element {
  const shell = useRef<HTMLDivElement>(null);
  useLandingMotion(shell);

  return (
    <div ref={shell} className="landing-shell">
      <div id="top" className="landing-hero">
        {/* Darker than the ground, so white text only gains contrast. */}
        <Dither pattern="waves" colors={['#0a55f0', '#0950e2', '#0746cb']} dotSize={2} speed={0.4} />
        <header className="landing-wrap landing-header">
          <a href="#top" className="landing-brand">
            <span aria-hidden="true" className="landing-brand-mark" />
            Pocmon
          </a>
          <nav aria-label="Main">
            <a href="#limit">Spending limit</a>
            <a href="#saving">Saving</a>
            <a href="#data">Your data</a>
            <button type="button" onClick={() => onStart('in')}>Sign in</button>
          </nav>
        </header>

        <section className="landing-wrap landing-split landing-hero-inner">
          <div className="landing-pitch">
            <h1>Know what’s left before the month runs out.</h1>
            <p>
              Pocmon is a money tracker for students. Write down what you spend, set a limit for the month,
              and get a warning while there’s still time to slow down.
            </p>
            <div className="landing-actions">
              <button type="button" onClick={() => onStart('up')} className="landing-button landing-button-light">
                Create your account
              </button>
              <PlayStoreLink />
              <button type="button" onClick={onIphone} className="landing-button landing-button-outline">
                <Icon name="add_square" className="landing-icon" />
                Add to iPhone
              </button>
            </div>
          </div>

          <div className="landing-statement">
            <div className="landing-statement-head">
              <h2>November so far</h2>
              <span>An example month</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Entry</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Left</th>
                </tr>
              </thead>
              <tbody>
                {STATEMENT.map((row) => (
                  <tr key={row.day}>
                    <td>{row.day}</td>
                    <th scope="row">
                      <span className="landing-entry">
                        <Icon name={row.icon} className="landing-icon" />
                        {row.entry}
                      </span>
                    </th>
                    <td className={row.amount.startsWith('+') ? 'landing-money-in' : undefined}>{row.amount}</td>
                    <td>{row.left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="landing-statement-total">
              <span>Left on 18 November</span>
              <strong>₹5,100</strong>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section id="limit" className="landing-wrap landing-split landing-limit">
          <SpendingChart />
          <div>
            <h2 className="landing-h2">₹5,100 left, but only ₹600 of it is for spending</h2>
            <p>
              A balance can look healthy right up to the day it isn’t. So Pocmon also watches the limit you
              set, and warns you when you’ve used 80% of it.
            </p>
            <p>
              In this example that happens on the 18th, with 12 days still to go. Early enough to skip a
              takeaway or two, and keep the rest for what you’re saving towards.
            </p>
          </div>
        </section>

        <SavingsCalculator />

        <section className="landing-wrap landing-section">
          <h2 className="landing-h2">Made for how students live</h2>
          <ul className="landing-features">
            {FEATURES.map((f) => (
              <li key={f.title} className="landing-split">
                <h3>
                  <Icon name={f.icon} className="landing-icon landing-icon-large" />
                  {f.title}
                </h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="data" className="landing-data">
          <Dither pattern="horizon" colors={['#12285f', '#17347c', '#1c3f96']} dotSize={2} speed={0.4} />
          <div className="landing-wrap landing-section">
            <h2 className="landing-h2">We never ask for your bank login, and we can’t move your money.</h2>
            <div className="landing-split">
              <div>
                <h3>With a Pocmon account</h3>
                <p>Your entries are kept in this browser, on this device. Clear the browser’s data and they go too.</p>
              </div>
              <div>
                <h3>With a Google account</h3>
                <p>Your entries are stored in the cloud with Google Firebase, so they follow you from phone to laptop.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-wrap landing-section landing-start">
          <h2>Start with the last thing you bought.</h2>
          <div className="landing-actions">
            <button type="button" onClick={() => onStart('up')} className="landing-button">
              Create your account
            </button>
            <PlayStoreLink />
            <button type="button" onClick={onIphone} className="landing-button landing-button-outline">
              <Icon name="add_square" className="landing-icon" />
              Add to iPhone
            </button>
          </div>
        </section>

        <section id="developer" className="landing-developer">
          <Dither pattern="waves" colors={['#0a55f0', '#0950e2', '#0746cb']} dotSize={2} speed={0.4} />
          <div className="landing-wrap landing-section">
            <h2>The developer</h2>
            <div className="landing-split">
              <p className="landing-studio">
                <svg aria-hidden="true" viewBox="90 22 412 548" fill="currentColor" fillRule="evenodd">
                  <path
                    transform="matrix(18.902826,0,0,16.469736,-5443.187091,-7559.087286)"
                    d="M308.579,460.768L293.124,465.001L303.256,477.955L295.753,493.025L314.03,475.582L297.677,467.978L312.106,467.978L308.579,460.768Z"
                  />
                </svg>
                Foge Studio
              </p>
              <div className="landing-note">
                <p>
                  We’re a studio of young builders. We make software for schools, shops and public services, and run our
                  own research lab alongside it.
                </p>
                <p>
                  Pocmon is held to the same standard as everything else we make: clear, durable, and useful in real
                  life.
                </p>
                <a
                  href="https://fogestudio.netlify.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="landing-button landing-button-light"
                >
                  Visit fogestudio.netlify.app
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-wrap landing-footer">
        <div>
          <span>© 2026 Pocmon, made by Foge Studio</span>
          <nav aria-label="Legal">
            <button type="button" onClick={() => onLegal('privacy')}>Privacy policy</button>
            <button type="button" onClick={() => onLegal('terms')}>Terms and conditions</button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
