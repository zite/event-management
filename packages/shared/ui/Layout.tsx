import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Toaster as SonnerToaster } from 'sonner';
import { cn } from './cn';
import { Skeleton } from './States';

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('rounded-lg border border-line bg-card', className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 sm:px-6', className)}>
      <div className="min-w-0">
        <h2 className="text-title text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-meta text-ink-3">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-col gap-4 pb-6 pt-8 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-micro uppercase text-ink-3">{eyebrow}</div>}
        <h1 className="text-balance font-display text-display font-semibold text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-pretty text-body text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Counts up from zero the first time it scrolls into view. */
export function AnimatedNumber({ value, format = v => Math.round(v).toLocaleString('en-US'), className }: {
  value: number;
  format?: (v: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const last = useRef(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(last.current, value, {
      duration: last.current === 0 ? 0.9 : 0.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: v => setShown(v),
    });
    last.current = value;
    return () => controls.stop();
  }, [inView, value, reduce]);
  return (
    <span ref={ref} className={cn('tabular', className)}>
      {format(shown)}
    </span>
  );
}

/** Hairlines between cells for each grid shape, so no cell ever gets a stray edge. */
function cellBorders(count: number, i: number): string {
  if (count === 2) return i === 1 ? 'border-l' : '';
  if (count === 3) return i > 0 ? 'max-sm:border-t sm:border-l' : '';
  // 4 or 5: two columns below lg, one row at lg.
  return cn(i % 2 === 1 && 'max-lg:border-l', i >= 2 && 'max-lg:border-t', i > 0 && 'lg:border-l');
}

export type Stat = { label: string; value: ReactNode; hint?: ReactNode; tone?: 'default' | 'warning' | 'danger' | 'success' };

/** One hairline-divided strip. Every cell is label · value · hint, so heights match. */
export function StatStrip({ stats, loading, className }: { stats: Stat[]; loading?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'grid overflow-hidden rounded-lg border border-line bg-card',
        stats.length === 4 && 'grid-cols-2 lg:grid-cols-4',
        stats.length === 3 && 'grid-cols-1 sm:grid-cols-3',
        stats.length === 5 && 'grid-cols-2 lg:grid-cols-5',
        stats.length === 2 && 'grid-cols-2',
        className,
      )}
    >
      {stats.map((s, i) => (
        <div key={s.label} className={cn('flex min-h-[116px] flex-col gap-1 border-line px-5 py-4 sm:px-6', cellBorders(stats.length, i))}>
          <span className="text-micro uppercase text-ink-3">{s.label}</span>
          {loading ? (
            <Skeleton className="mt-1 h-9 w-24" />
          ) : (
            <span
              className={cn(
                'font-display text-display font-semibold',
                s.tone === 'warning' ? 'text-warning' : s.tone === 'danger' ? 'text-danger' : s.tone === 'success' ? 'text-success' : 'text-ink',
              )}
            >
              {s.value}
            </span>
          )}
          <span className="min-h-[18px] text-meta text-ink-3">{loading ? '' : s.hint}</span>
        </div>
      ))}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-xs border border-line-strong bg-card px-1 font-sans text-[11px] font-semibold text-ink-2 shadow-[inset_0_-1px_0_rgb(var(--line-strong))]">
      {children}
    </kbd>
  );
}

export function Toaster({ theme = 'light', offset }: { theme?: 'light' | 'dark'; offset?: number | string }) {
  return (
    <SonnerToaster
      theme={theme}
      position="bottom-center"
      gap={8}
      offset={offset}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-[min(92vw,400px)] items-center gap-3 rounded-lg bg-ink px-4 py-3 text-ui text-paper shadow-pop font-sans',
          title: 'font-semibold',
          description: 'text-meta opacity-80',
          actionButton: 'ml-auto rounded-sm bg-paper/15 px-2.5 py-1 text-meta font-semibold text-paper hover:bg-paper/25',
          // Toasts are inverse (ink surface), so each icon takes the other theme's tone.
          success: '[&_[data-icon]]:text-[#4CC38A] dark:[&_[data-icon]]:text-[#1D7448]',
          error: '[&_[data-icon]]:text-[#FF6B5E] dark:[&_[data-icon]]:text-[#BD3228]',
          warning: '[&_[data-icon]]:text-[#F0A53A] dark:[&_[data-icon]]:text-[#935400]',
          info: '[&_[data-icon]]:text-[#6EA8FF] dark:[&_[data-icon]]:text-[#2A5FA3]',
        },
      }}
    />
  );
}

/** Column header and row styles for plain tables. */
export const table = {
  wrap: 'overflow-x-auto rounded-lg border border-line bg-card',
  table: 'w-full border-collapse text-left',
  th: 'h-10 whitespace-nowrap border-b border-line bg-sunken/70 px-4 text-micro uppercase text-ink-3 first:pl-5 last:pr-5',
  tr: 'group h-12 border-b border-line transition-colors last:border-b-0 hover:bg-hover/70',
  td: 'px-4 text-ui text-ink first:pl-5 last:pr-5',
};
