interface IconProps {
  name: string;
  className?: string;
}

/** Material Symbols (Outlined) glyph. Decorative by default. */
export function Icon({ name, className }: IconProps): JSX.Element {
  return (
    <span className={`material-symbols-outlined ${className ?? ''}`} aria-hidden="true">
      {name}
    </span>
  );
}
