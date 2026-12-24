import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

/** Smooth scrolling plus the landing page's animations. Skipped for reduced motion. */
export function useLandingMotion(scope: RefObject<HTMLElement>): void {
  useLayoutEffect(() => {
    const media = gsap.matchMedia(scope);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ autoRaf: false, anchors: true });
      const raf = (time: number): void => lenis.raf(time * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);

      gsap
        .timeline({ defaults: { duration: 0.9, ease: 'power3.out' } })
        .from('.landing-pitch > *', { y: 28, opacity: 0, stagger: 0.09 })
        .from('.landing-statement', { y: 72, opacity: 0 }, 0.1)
        .from('.landing-statement tbody tr', { opacity: 0, duration: 0.4, stagger: 0.07 }, 0.5);

      const resetChart = animateChart(scope.current);

      const promise = SplitText.create('.landing-data .landing-h2', { type: 'words' });
      gsap.from(promise.words, {
        opacity: 0.18,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: '.landing-data', start: 'top 80%', end: 'clamp(top 30%)', scrub: 0.5 },
      });
      gsap
        .timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: { trigger: '.landing-data .landing-split', start: 'clamp(top 85%)' },
        })
        .fromTo('.landing-data .landing-split > div', { '--rule': 0 }, { '--rule': 1, duration: 1, stagger: 0.15 })
        .from('.landing-data .landing-split > div > *', { y: 16, opacity: 0, duration: 0.7, stagger: 0.08 }, 0.2);

      return () => {
        resetChart();
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, [scope]);
}

/** Draws the spending curve, with the dot, the dithered area and the amount following it. */
function animateChart(root: HTMLElement | null): () => void {
  const find = <T extends Element>(name: string): T | null => root?.querySelector<T>(`[data-chart="${name}"]`) ?? null;
  const curve = find<SVGPathElement>('curve');
  const dot = find<SVGCircleElement>('dot');
  const area = find<HTMLElement>('area');
  const amount = find<SVGTSpanElement>('amount');
  const percent = find<SVGTSpanElement>('percent');
  if (!curve || !dot || !area || !amount || !percent) return () => {};

  const length = curve.getTotalLength();
  const draw = (at: number): void => {
    const { x, y } = curve.getPointAtLength(length * at);
    curve.style.strokeDashoffset = String(1 - at);
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(y));
    // The chart's viewBox is 502 wide from x = 9; ₹3,200 is 230 units above y = 290.
    area.style.clipPath = `inset(0 ${100 - ((x - 9) / 502) * 100}% 0 0)`;
    const rupees = Math.round((((290 - y) / 230) * 3200) / 10) * 10;
    amount.textContent = `₹${rupees.toLocaleString('en-IN')}`;
    percent.textContent = `${Math.round(rupees / 30)}%`; // of the ₹3,000 limit
  };

  const pen = { at: 0 };
  draw(0);
  gsap
    .timeline({ scrollTrigger: { trigger: '.landing-chart', start: 'top 70%' } })
    .to(pen, { at: 1, duration: 1.8, ease: 'power2.inOut', onUpdate: () => draw(pen.at) })
    .from('[data-chart="spent"]', { opacity: 0, duration: 0.4 }, 0.7)
    .fromTo('[data-chart="rest"]', { opacity: 0, attr: { x2: 310, y2: 117.5 } }, { opacity: 1, attr: { x2: 510, y2: 74.4 }, duration: 0.8, ease: 'power2.out' })
    .from('[data-chart="rest-label"]', { opacity: 0, duration: 0.4 }, '<0.3');

  return () => draw(1);
}
