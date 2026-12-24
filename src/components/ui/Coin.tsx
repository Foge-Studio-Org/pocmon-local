import { useId } from 'react';
import { ICONS } from './icons';
import { LOGO, LOGO_TRANSFORM } from '../LoadingScreen';

interface CoinProps {
  /** Struck along the top edge. Leave out on small coins, where it cannot be read. */
  name?: string;
  /** Struck along the bottom edge. */
  detail?: string;
  /** A key of ICONS. The Pocmon mark when left out. */
  icon?: string;
  className?: string;
}

/** The widest text that fits along half of the rim, in viewBox units. */
const RIM_LENGTH = 190;

/** A badge drawn as a coin. Decorative, so say the same in text beside it. */
export function Coin({ name, detail, icon, className }: CoinProps): JSX.Element {
  const id = useId();
  const drawing = icon ? ICONS[icon] : null;

  const rimText = (text: string, side: 'top' | 'bottom'): JSX.Element => (
    <text
      fontSize="17"
      fontWeight="600"
      fill="#ffffff"
      textAnchor="middle"
      // Only long text is squeezed. About 9 units per letter at this size.
      {...(text.length * 9 > RIM_LENGTH ? { textLength: RIM_LENGTH, lengthAdjust: 'spacingAndGlyphs' } : {})}
    >
      <textPath href={`#${id}-${side}`} startOffset="50%">
        {text}
      </textPath>
    </text>
  );

  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={`shrink-0 ${className ?? ''}`}>
      <path id={`${id}-top`} d="M31 100a69 69 0 0 1 138 0" fill="none" />
      <path id={`${id}-bottom`} d="M19 100a81 81 0 0 0 162 0" fill="none" />
      <circle cx="100" cy="100" r="99" fill="#003baf" />
      <circle cx="100" cy="100" r="95" fill="none" stroke="#b5c4ff" strokeOpacity="0.6" strokeWidth="5" strokeDasharray="1.6 3.4" />
      <circle cx="100" cy="100" r="90" fill="#0a5cff" />
      <circle cx="100" cy="100" r="58" fill="#0746cb" stroke="#b5c4ff" strokeOpacity="0.7" strokeWidth="1.5" />
      {name && rimText(name, 'top')}
      {detail && rimText(detail, 'bottom')}
      {drawing ? (
        <g
          transform="translate(64 64) scale(3)"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={drawing.d} />
          {drawing.dot && (
            <circle cx={drawing.dot[0]} cy={drawing.dot[1]} r={drawing.dot[2]} fill="#ffffff" stroke="none" />
          )}
        </g>
      ) : (
        <svg x="60" y="60" width="80" height="80" viewBox="0 0 1276 1276">
          <path transform={LOGO_TRANSFORM} d={LOGO} fill="#ffffff" />
        </svg>
      )}
    </svg>
  );
}
