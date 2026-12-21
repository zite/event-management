import { ArrowRight } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { cn } from '@project/shared/ui';
import { Reveal } from './Reveal';

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-page px-5 sm:px-8', className)}>{children}</div>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 text-micro uppercase text-ink-3', className)}>
      <span className="h-px w-6 bg-line-strong" aria-hidden />
      {children}
    </div>
  );
}

/** Eyebrow, display title, an optional line of context and an action on the right. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
  as: Tag = 'h2',
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <Reveal className={cn('mb-10 flex flex-col gap-6 sm:mb-14 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-3xl">
        {eyebrow && <Eyebrow className="mb-5">{eyebrow}</Eyebrow>}
        <Tag className="text-balance font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[56px]">{title}</Tag>
        {description && <p className="mt-5 max-w-2xl text-pretty text-[17px] leading-[26px] text-ink-2">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

/** A text link with an arrow that nudges on hover. */
export function ArrowLink({ to, children, className, external }: { to: string; children: ReactNode; className?: string; external?: boolean }) {
  const cls = cn('group inline-flex items-center gap-1.5 rounded-sm text-ui font-semibold text-ink underline-offset-4 hover:underline', className);
  const arrow = <ArrowRight size={16} weight="bold" className="transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5" />;
  if (external)
    return (
      <a href={to} className={cls} target="_blank" rel="noreferrer">
        {children}
        {arrow}
      </a>
    );
  return (
    <Link to={to} className={cls}>
      {children}
      {arrow}
    </Link>
  );
}

/** The page title block every inner page opens with. */
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: ReactNode; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <Container className="pb-10 pt-12 sm:pb-14 sm:pt-20">
      <Reveal>
        <Eyebrow className="mb-6">{eyebrow}</Eyebrow>
        <h1 className="max-w-5xl text-balance font-display text-[48px] font-semibold leading-[0.98] tracking-[-0.04em] text-ink sm:text-[80px]">{title}</h1>
        {description && <p className="mt-6 max-w-2xl text-pretty text-[17px] leading-[27px] text-ink-2 sm:text-[19px] sm:leading-[29px]">{description}</p>}
        {children}
      </Reveal>
    </Container>
  );
}
