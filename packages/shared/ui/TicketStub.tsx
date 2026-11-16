import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import type { MouseEvent } from 'react';
import { EVENT, eventDateRange } from '../event';
import { cn } from './cn';
import { EventMark } from './EventBits';

export type TicketStubProps = {
  attendeeName: string;
  ticketName: string;
  code: string;
  status?: 'Confirmed' | 'Waitlisted' | 'Cancelled' | string | null;
  company?: string | null;
  checkedIn?: boolean;
  /** Tilt toward the pointer. Event Site only. */
  interactive?: boolean;
  /** Background the perforation notches cut through to. */
  notchClassName?: string;
  className?: string;
};

/**
 * The ticket as an object: body, perforation, stub with QR and code.
 * Waitlisted and cancelled tickets swap the QR for a stamp, because neither
 * should get anyone through the door.
 */
export function TicketStub({
  attendeeName,
  ticketName,
  code,
  status = 'Confirmed',
  company,
  checkedIn,
  interactive,
  notchClassName = 'bg-paper',
  className,
}: TicketStubProps) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateY = useSpring(useTransform(mx, [0, 1], [-7, 7]), { stiffness: 220, damping: 22 });
  const rotateX = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 220, damping: 22 });
  const glare = useTransform(mx, x => `radial-gradient(420px circle at ${x * 100}% 30%, rgb(255 255 255 / 0.55), transparent 55%)`);
  const tilt = interactive && !reduce;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!tilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  const usable = status === 'Confirmed';
  const stamp = status === 'Waitlisted' ? 'Waitlisted' : status === 'Cancelled' ? 'Cancelled' : null;

  return (
    <div style={{ perspective: 1200 }} className={cn('w-full', className)}>
      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={tilt ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        className="relative flex w-full flex-col overflow-hidden rounded-2xl bg-card shadow-ticket ring-1 ring-line sm:flex-row"
      >
        {tilt && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10 opacity-60 mix-blend-soft-light"
            style={{ background: glare }}
          />
        )}

        <div className="relative flex min-w-0 flex-1 flex-col gap-6 p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <EventMark size="sm" />
            <div className="min-w-0">
              <div className="truncate font-display text-title font-semibold text-ink">{EVENT.name}</div>
              <div className="truncate text-meta text-ink-3">
                {eventDateRange()} · {EVENT.venue.name}
              </div>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-micro uppercase text-ink-3">Attendee</div>
            <div className="mt-1 truncate font-display text-display-sm font-semibold text-ink">{attendeeName}</div>
            {company && <div className="truncate text-ui text-ink-2">{company}</div>}
          </div>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <div>
              <div className="text-micro uppercase text-ink-3">Ticket</div>
              <div className="mt-1 text-ui font-semibold text-ink">{ticketName}</div>
            </div>
            <div>
              <div className="text-micro uppercase text-ink-3">Doors</div>
              <div className="mt-1 text-ui font-semibold text-ink">{EVENT.doorsOpen}</div>
            </div>
            {checkedIn && (
              <div className="rounded-full bg-success/10 px-2.5 py-1 text-meta font-semibold text-success">Checked in</div>
            )}
          </div>
        </div>

        {/* Perforation: a dashed rule with a notch at each end. */}
        <div className="relative h-0 sm:h-auto sm:w-0">
          <span className={cn('absolute -left-3 -top-3 size-6 rounded-full sm:-left-3 sm:-top-3', notchClassName)} />
          <span className={cn('absolute -right-3 -top-3 size-6 rounded-full sm:-bottom-3 sm:-left-3 sm:right-auto sm:top-auto', notchClassName)} />
          <span className="absolute inset-x-5 top-0 border-t-2 border-dashed border-line-strong sm:inset-x-auto sm:inset-y-5 sm:left-0 sm:top-5 sm:border-l-2 sm:border-t-0" />
        </div>

        <div className="relative flex flex-col items-center justify-center gap-3 bg-sunken/50 p-6 sm:w-[210px] sm:p-7">
          <div className={cn('relative rounded-lg bg-card p-2.5 ring-1 ring-line', !usable && 'opacity-30 grayscale')}>
            <QRCodeSVG value={code} size={128} level="M" bgColor="transparent" fgColor="rgb(27 24 20)" className="block" />
          </div>
          {stamp && (
            <span
              className={cn(
                'absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-md border-2 border-current bg-card/80 px-3 py-1 font-display text-title font-bold uppercase tracking-wider backdrop-blur-sm',
                status === 'Cancelled' ? 'text-danger' : 'text-warning',
              )}
            >
              {stamp}
            </span>
          )}
          <div className="text-center">
            <div className="text-micro uppercase text-ink-3">Confirmation</div>
            <div className="mt-0.5 font-mono text-[15px] font-semibold tracking-wider text-ink">{code}</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
