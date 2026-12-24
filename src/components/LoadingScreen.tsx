import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

interface LoadingScreenProps {
  theme?: 'light' | 'dark';
  /** Called each time the logo has been drawn in full. */
  onDrawn?: () => void;
}

/** The outline from public/pocmon.svg, which LOGO_TRANSFORM places in a 1276 by 1276 box. */
export const LOGO =
  'M511.534,348.848C510.495,347.684 490.686,315.723 502.635,309.692C516.262,302.814 589.475,303.871 593.295,307.579C597.114,311.286 529.147,331.198 525.55,331.94C521.954,332.681 574.494,314.572 571.714,312.028C568.934,309.485 518.899,310.542 508.869,316.679C499.691,322.294 512.573,350.012 511.534,348.848Z';

export const LOGO_TRANSFORM =
  'scale(0.1) matrix(114.670029,0,0,202.661475,-56247.086961,-59540.362854)';

/** The pen stroke down the middle of that outline, tip to tip. */
const STROKE =
  'M246 1130C215 1010 175 860 150 705C140 640 130 590 135 540C137 480 140 440 163 405C190 360 270 335 363 315C440 300 530 288 618 286C710 281 790 282 870 287C960 292 1050 298 1090 310C1070 350 1010 395 925 450C840 510 720 585 617 646C540 690 470 730 405 767';

export function LoadingScreen({ theme = 'light', onDrawn }: LoadingScreenProps): JSX.Element {
  const root = useRef<HTMLElement>(null);
  const stroke = useRef<SVGPathElement>(null);
  const ball = useRef<SVGCircleElement>(null);

  useLayoutEffect(() => {
    const path = stroke.current;
    const dot = ball.current;
    if (!path || !dot) return;

    const media = gsap.matchMedia(root);
    // Reduced motion: the finished logo, with no ball.
    media.add('(prefers-reduced-motion: reduce)', () => onDrawn?.());
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const length = path.getTotalLength();
      const pen = { at: 0 };
      const move = (): void => {
        const { x, y } = path.getPointAtLength(length * pen.at);
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
        path.style.strokeDashoffset = String(1 - pen.at);
      };

      const timeline = gsap
        .timeline({ repeat: -1 })
        .set(pen, { at: 0, onComplete: move })
        .fromTo(dot, { attr: { r: 0 } }, { attr: { r: 62 }, duration: 0.35, ease: 'back.out(2.5)' })
        .to(pen, { at: 1, duration: 1.15, ease: 'power2.inOut', onUpdate: move })
        .to(dot, { attr: { r: 0 }, duration: 0.2, ease: 'power2.in' })
        .add(() => onDrawn?.(), '+=0.15')
        // Only reached while there is still something to wait for.
        .to('.loading-logo', { opacity: 0, duration: 0.25 }, '+=0.35');
      move();
      return () => timeline.kill();
    });
    return () => media.revert();
    // The drawing runs once per mount; `onDrawn` is a stable setter.
  }, []);

  return (
    <main
      ref={root}
      role="status"
      aria-label="Loading Pocmon"
      className={`reserve-loading-screen ${theme === 'dark' ? 'reserve-loading-dark' : 'reserve-loading-light'}`}
    >
      <svg aria-hidden="true" className="loading-mark" viewBox="0 0 1276 1276">
        <mask id="loading-stroke" maskUnits="userSpaceOnUse" x="0" y="0" width="1276" height="1276">
          <path
            ref={stroke}
            d={STROKE}
            pathLength={1}
            strokeDasharray="1 1"
            fill="none"
            stroke="#fff"
            strokeWidth="196"
            strokeLinejoin="round"
          />
        </mask>
        <g className="loading-logo" mask="url(#loading-stroke)">
          <path
            transform={LOGO_TRANSFORM}
            d={LOGO}
            fill="currentColor"
          />
        </g>
        <circle ref={ball} className="loading-ball" cx="246" cy="1130" r="0" />
      </svg>
    </main>
  );
}
