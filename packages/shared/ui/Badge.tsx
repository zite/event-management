import type { ReactNode } from 'react';
import { cn } from './cn';

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

const toneClass: Record<Tone, string> = {
  neutral: 'bg-ink/[0.06] text-ink-2 dark:bg-ink/10',
  accent: 'bg-accent/10 text-accent dark:bg-accent/15',
  success: 'bg-success/10 text-success dark:bg-success/15',
  warning: 'bg-warning/10 text-warning dark:bg-warning/15',
  danger: 'bg-danger/10 text-danger dark:bg-danger/15',
  info: 'bg-info/10 text-info dark:bg-info/15',
};

const dotClass: Record<Tone, string> = {
  neutral: 'bg-ink-3',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
};

/** Every status word in the data model, mapped to the tone it carries. */
export const STATUS_TONE: Record<string, Tone> = {
  Confirmed: 'success',
  Waitlisted: 'warning',
  Cancelled: 'neutral',
  'Checked in': 'success',
  Free: 'neutral',
  Unpaid: 'warning',
  Paid: 'success',
  Refunded: 'danger',
  Invited: 'info',
  Declined: 'danger',
  Prospect: 'neutral',
  Committed: 'info',
  Draft: 'neutral',
  Published: 'success',
  'To Do': 'neutral',
  'In Progress': 'info',
  Done: 'success',
  Estimated: 'neutral',
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
  Public: 'success',
  Hidden: 'neutral',
  'On sale': 'success',
  'Sold out': 'danger',
  'Not on sale': 'neutral',
  'Sales ended': 'neutral',
  Scheduled: 'info',
  Sent: 'success',
};

export function Badge({
  tone = 'neutral',
  dot,
  icon,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-meta font-medium',
        toneClass[tone],
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dotClass[tone])} aria-hidden />}
      {icon}
      {children}
    </span>
  );
}

/** A status word with its tone and dot, e.g. "● Waitlisted". */
export function StatusBadge({ status, className }: { status: string | null | undefined; className?: string }) {
  if (!status) return null;
  return (
    <Badge tone={STATUS_TONE[status] ?? 'neutral'} dot className={className}>
      {status}
    </Badge>
  );
}
