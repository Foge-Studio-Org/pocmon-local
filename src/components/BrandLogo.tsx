export function BrandLogo(): JSX.Element {
  return (
    <span className="inline-flex items-center gap-gutter-sm">
      <span className="brand-logo-mark">
        <img src="/pocmon.svg" alt="" />
      </span>
      <span className="font-display text-headline-sm font-bold tracking-tight text-light-on-surface">
        Pocmon
      </span>
    </span>
  );
}
