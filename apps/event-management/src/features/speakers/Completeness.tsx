import { Tooltip, cn } from '@project/shared/ui';

export const DETAILS = ['Headshot', 'Bio', 'Job title', 'Travel', 'Slides'] as const;

/** Five dots, one per detail a speaker owes us, filled once it's in. */
export function Completeness({ missing, className }: { missing: string[]; className?: string }) {
  const done = DETAILS.length - DETAILS.filter(d => missing.includes(d)).length;
  const label = missing.length ? `Missing: ${missing.map(m => m.toLowerCase()).join(', ')}` : 'Every detail is in';
  return (
    <Tooltip content={label}>
      <span className={cn('inline-flex items-center gap-2', className)}>
        <span className="sr-only">{label}</span>
        <span className="flex items-center gap-1" aria-hidden>
          {DETAILS.map(d => (
            <span
              key={d}
              className={cn('size-2 rounded-full transition-colors', missing.includes(d) ? 'bg-card ring-1 ring-inset ring-line-strong' : 'bg-success')}
            />
          ))}
        </span>
        <span className={cn('tabular text-meta', missing.length ? 'text-ink-3' : 'font-medium text-success')}>
          {missing.length ? `${done} of ${DETAILS.length}` : 'All in'}
        </span>
      </span>
    </Tooltip>
  );
}
