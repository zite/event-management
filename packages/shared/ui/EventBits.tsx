import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { EVENT } from '../event';
import { fmtNumber, pigmentFor } from '../format';
import { cn } from './cn';
import { easeOutExpo } from './motion';

/** The event's monogram on an accent tile. */
export function EventMark({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const s = {
    sm: 'size-7 rounded-[7px] text-[11px]',
    md: 'size-9 rounded-[9px] text-[13px]',
    lg: 'size-12 rounded-xl text-[17px]',
    xl: 'size-16 rounded-2xl text-[22px]',
  }[size];
  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden bg-accent font-display font-extrabold tracking-[-0.04em] text-on-accent',
        'shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(var(--shadow)/0.25)]',
        s,
        className,
      )}
      aria-hidden
    >
      <span className="absolute -right-1/4 -top-1/4 size-3/4 rounded-full bg-white/15" />
      <span className="relative">{EVENT.monogram}</span>
    </span>
  );
}

/**
 * Sold vs capacity, with the waitlist as a hatched overflow.
 * Labels always say the numbers, so nobody does arithmetic.
 */
export function CapacityMeter({
  sold,
  capacity,
  waitlisted = 0,
  showLabel = true,
  size = 'md',
  className,
}: {
  sold: number;
  capacity: number;
  waitlisted?: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ratio = capacity > 0 ? Math.min(1, sold / capacity) : 0;
  const full = capacity > 0 && sold >= capacity;
  const low = !full && capacity > 0 && capacity - sold <= Math.max(5, capacity * 0.1);
  const waitRatio = capacity > 0 ? Math.min(0.3, waitlisted / capacity) : 0;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className={cn('flex w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line', size === 'sm' ? 'h-1.5' : 'h-2')}>
        <motion.div
          className={cn('h-full rounded-full', full ? 'bg-ink' : low ? 'bg-warning' : 'bg-ink')}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${ratio * 100}%` }}
          transition={{ duration: 0.8, ease: easeOutExpo }}
        />
        {waitlisted > 0 && full && (
          <motion.div
            className="hatch ml-0.5 h-full rounded-full"
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${waitRatio * 100}%` }}
            transition={{ duration: 0.8, delay: 0.3, ease: easeOutExpo }}
          />
        )}
      </div>
      {showLabel && (
        <div className="flex items-center justify-between gap-3 text-meta">
          <span className="tabular text-ink-2">
            <span className="font-semibold text-ink">{fmtNumber(sold)}</span> of {fmtNumber(capacity)} sold
          </span>
          <span className={cn('tabular', full ? 'font-semibold text-danger' : low ? 'font-semibold text-warning' : 'text-ink-3')}>
            {full
              ? waitlisted > 0
                ? `Sold out · ${fmtNumber(waitlisted)} waitlisted`
                : 'Sold out'
              : `${fmtNumber(capacity - sold)} left`}
          </span>
        </div>
      )}
    </div>
  );
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Days / hours / minutes / seconds to the event's start, as big segmented numerals. */
export function Countdown({ className, tone = 'ink' }: { className?: string; tone?: 'ink' | 'paper' }) {
  const now = useNow(1000);
  const ms = Math.max(0, new Date(EVENT.startsAt).getTime() - now.getTime());
  const parts = [
    { label: 'Days', value: Math.floor(ms / 86_400_000) },
    { label: 'Hours', value: Math.floor(ms / 3_600_000) % 24 },
    { label: 'Minutes', value: Math.floor(ms / 60_000) % 60 },
    { label: 'Seconds', value: Math.floor(ms / 1000) % 60 },
  ];
  return (
    <div className={cn('flex items-start gap-4 sm:gap-6', className)} aria-label="Time until the event starts">
      {parts.map((p, i) => (
        <div key={p.label} className="flex items-start gap-4 sm:gap-6">
          <div className="flex flex-col">
            <span className={cn('tabular font-display text-display-lg font-semibold leading-none', tone === 'paper' ? 'text-paper' : 'text-ink')}>
              {String(p.value).padStart(2, '0')}
            </span>
            <span className={cn('mt-2 text-micro uppercase', tone === 'paper' ? 'text-paper/70' : 'text-ink-3')}>{p.label}</span>
          </div>
          {i < parts.length - 1 && <span className={cn('font-display text-display-lg leading-none', tone === 'paper' ? 'text-paper/40' : 'text-line-strong')}>:</span>}
        </div>
      ))}
    </div>
  );
}

const wordmarkStyles = {
  1: 'font-display font-extrabold tracking-[-0.04em]',
  2: 'font-serif italic tracking-[-0.01em]',
  3: 'font-sans font-black uppercase tracking-[0.14em] text-[0.78em]',
  4: 'font-display font-medium tracking-[-0.03em]',
  5: 'font-sans font-semibold tracking-[-0.02em]',
} as const;

/** A sponsor without a logo gets a typographic wordmark, styled from its name. */
export function Wordmark({ name, logo, className }: { name: string; logo?: string | null; className?: string }) {
  if (logo) return <img src={logo} alt={name} className={cn('max-h-full max-w-full object-contain', className)} loading="lazy" />;
  return <span className={cn('whitespace-nowrap leading-none', wordmarkStyles[pigmentFor(name)], className)}>{name}</span>;
}
