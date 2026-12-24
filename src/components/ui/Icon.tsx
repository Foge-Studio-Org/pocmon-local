import { ICONS } from './icons';

interface IconProps {
  /** A key of ICONS. */
  name: string;
  className?: string;
}

/** Decorative line icon, sized by the surrounding text. */
export function Icon({ name, className }: IconProps): JSX.Element {
  const { d, dot } = ICONS[name];
  return (
    <svg
      aria-hidden="true"
      className={`icon ${className ?? ''}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
      {dot && <circle cx={dot[0]} cy={dot[1]} r={dot[2]} fill="currentColor" stroke="none" />}
    </svg>
  );
}
