import { ArrowClockwise, type Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { cn } from './cn';

/** A shimmering block. Compose these into the shape of the content that is loading. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-md', className)} aria-hidden />;
}

/** Rows of skeleton lines shaped like a table. */
export function SkeletonRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('divide-y divide-line', className)} aria-busy aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex h-12 items-center gap-4 px-4">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="h-3.5 w-[22%]" />
          <Skeleton className="h-3.5 w-[16%]" />
          <Skeleton className="ml-auto h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon: IconCmp,
  title,
  description,
  action,
  compact,
  className,
}: {
  icon: Icon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mx-auto flex max-w-md animate-rise-in flex-col items-center text-center',
        compact ? 'gap-2 py-8' : 'gap-3 py-16',
        className,
      )}
    >
      <span
        className={cn(
          'grid place-items-center rounded-full bg-sunken text-ink-2 ring-1 ring-line',
          compact ? 'mb-1 size-11' : 'mb-2 size-14',
        )}
      >
        <IconCmp size={compact ? 22 : 28} weight="duotone" />
      </span>
      <h3 className={cn('text-balance font-display font-semibold text-ink', compact ? 'text-title' : 'text-display-sm')}>{title}</h3>
      {description && <p className="text-pretty text-body text-ink-2">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'This didn’t load',
  error,
  onRetry,
  className,
}: {
  title?: string;
  error?: unknown;
  onRetry?: () => void;
  className?: string;
}) {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : null;
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center gap-3 py-14 text-center', className)} role="alert">
      <h3 className="font-display text-title text-ink">{title}</h3>
      <p className="text-ui text-ink-2">{message ?? 'Something went wrong on our side. Try again in a moment.'}</p>
      {onRetry && (
        <Button size="sm" icon={<ArrowClockwise size={16} />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
