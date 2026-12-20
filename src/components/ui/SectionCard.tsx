import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface SectionCardProps {
  title: string;
  icon?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Comic paper panel: 2px ink border, hard offset shadow, Biski header. */
export function SectionCard({
  title,
  icon,
  action,
  children,
  className,
}: SectionCardProps): JSX.Element {
  return (
    <section
      className={`comic-card p-gutter-xl flex flex-col gap-gutter-lg ${className ?? ''}`}
    >
      <header className="flex items-center justify-between gap-gutter-md">
        <h2 className="flex items-center gap-gutter-sm font-display text-headline-sm text-ink-primary">
          {icon && (
            <span className="comic-badge w-10 h-10 bg-mint-cream text-ink-primary shrink-0">
              <Icon name={icon} className="text-title-md" />
            </span>
          )}
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
