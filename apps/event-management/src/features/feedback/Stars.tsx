import { Star } from '@phosphor-icons/react';
import { cn } from '@project/shared/ui';

export function Stars({ value, size = 14, className }: { value: number | null; size?: number; className?: string }) {
  const v = value ?? 0;
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={value ? `${value} out of 5` : 'Not rated'}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} weight={i <= v ? 'fill' : 'regular'} className={i <= v ? 'text-ink' : 'text-line-strong'} aria-hidden />
      ))}
    </span>
  );
}
