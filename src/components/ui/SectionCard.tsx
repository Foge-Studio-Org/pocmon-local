import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface SectionCardProps {
  title: string;
  icon?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Bordered panel with an icon and title. */
export function SectionCard({
  title,
  icon,
  action,
  children,
  className,
}: SectionCardProps): JSX.Element {
  return (
    <section
      className={`comic-card p-5 sm:p-gutter-xl flex flex-col gap-gutter-lg ${className ?? ''}`}
    >
      <header className="flex items-center justify-between gap-gutter-md">
        <h2 className="flex items-center gap-gutter-sm font-display text-headline-sm text-ink-primary">
          {icon && <Icon name={icon} className="text-title-md text-light-primary" />}
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
