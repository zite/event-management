import { ArrowClockwise, ArrowCounterClockwise, Checks, CurrencyDollar, ForkKnife, MagnifyingGlass, Prohibit, Question, SignIn, WarningCircle, type Icon } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { firstName, fmtMoney, fmtTime } from '@project/shared/format';
import { entryRefusal } from '@project/shared/server/checkin-door';
import { Avatar, Button, cn, easeOutExpo, springSoft } from '@project/shared/ui';
import type { Attendee } from './queries';
import type { Overlay } from './useDoorFlow';

const AUTO_DISMISS_MS = 2500;

type Tone = 'success' | 'warning' | 'danger';

const toneOf = (o: Overlay): Tone => (o.kind === 'success' ? 'success' : o.kind === 'already' ? 'warning' : 'danger');

const wash: Record<Tone, string> = {
  success: 'bg-success/[0.14]',
  warning: 'bg-warning/[0.14]',
  danger: 'bg-danger/[0.14]',
};

const glow: Record<Tone, string> = {
  success: 'radial-gradient(120% 65% at 50% 0%, rgb(var(--success) / 0.42), transparent 72%)',
  warning: 'radial-gradient(120% 65% at 50% 0%, rgb(var(--warning) / 0.40), transparent 72%)',
  danger: 'radial-gradient(120% 65% at 50% 0%, rgb(var(--danger) / 0.40), transparent 72%)',
};

const disc: Record<Tone, string> = {
  success: 'bg-success text-paper shadow-[0_0_0_10px_rgb(var(--success)/0.16),0_0_0_22px_rgb(var(--success)/0.07)]',
  warning: 'bg-warning text-paper shadow-[0_0_0_10px_rgb(var(--warning)/0.16),0_0_0_22px_rgb(var(--warning)/0.07)]',
  danger: 'bg-danger text-paper shadow-[0_0_0_10px_rgb(var(--danger)/0.16),0_0_0_22px_rgb(var(--danger)/0.07)]',
};

const eyebrowTone: Record<Tone, string> = { success: 'text-success', warning: 'text-warning', danger: 'text-danger' };

/**
 * The full-screen answer at the door: green, amber or red, readable from arm's
 * length. Tapping anywhere outside its buttons continues to the next person.
 */
export function ResultOverlay({
  overlay,
  onDismiss,
  onRetry,
  onUndo,
  onSearch,
  undoPending,
}: {
  overlay: Overlay | null;
  onDismiss: () => void;
  onRetry: () => void;
  onUndo: (a: Attendee) => void;
  onSearch: () => void;
  undoPending: boolean;
}) {
  return (
    <AnimatePresence>
      {overlay && (
        <OverlayBody
          key={overlay.kind === 'notFound' ? `nf-${overlay.code}` : `${overlay.kind}-${overlay.attendee?.id ?? 'x'}`}
          overlay={overlay}
          onDismiss={onDismiss}
          onRetry={onRetry}
          onUndo={onUndo}
          onSearch={onSearch}
          undoPending={undoPending}
        />
      )}
    </AnimatePresence>
  );
}

function OverlayBody({
  overlay,
  onDismiss,
  onRetry,
  onUndo,
  onSearch,
  undoPending,
}: {
  overlay: Overlay;
  onDismiss: () => void;
  onRetry: () => void;
  onUndo: (a: Attendee) => void;
  onSearch: () => void;
  undoPending: boolean;
}) {
  const reduce = useReducedMotion();
  const tone = toneOf(overlay);
  const autoDismiss = overlay.kind === 'success' && overlay.autoDismiss;
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  useEffect(() => {
    if (!autoDismiss) return;
    const t = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [autoDismiss, onDismiss]);

  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="door-result-title"
      className="fixed inset-0 z-[70] flex cursor-pointer select-none flex-col overflow-y-auto bg-paper"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.16 } }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: easeOutExpo } }}
      onClick={onDismiss}
    >
      <div aria-hidden className={cn('pointer-events-none fixed inset-0', wash[tone])} />
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ backgroundImage: glow[tone] }} />

      <motion.div
        className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-7 px-6 pb-6 pt-[max(48px,env(safe-area-inset-top))] text-center [@media(max-height:520px)]:gap-4 [@media(max-height:520px)]:pt-6"
        initial={reduce ? false : { scale: 0.9, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={reduce ? undefined : { scale: 0.97, opacity: 0 }}
        transition={springSoft}
      >
        <ToneDisc tone={tone} overlay={overlay} />
        <Content overlay={overlay} tone={tone} />
        <Actions overlay={overlay} stop={stop} onDismiss={onDismiss} onRetry={onRetry} onUndo={onUndo} onSearch={onSearch} undoPending={undoPending} continueRef={continueRef} />
      </motion.div>

      <div className="pointer-events-none relative flex shrink-0 flex-col items-center gap-3 pb-[max(20px,env(safe-area-inset-bottom))] pt-2">
        <span className="text-ui font-medium text-ink-2">Tap anywhere to continue</span>
        {autoDismiss && (
          <span className="h-1 w-40 overflow-hidden rounded-full bg-ink/10" aria-hidden>
            <motion.span
              className="block h-full origin-left rounded-full bg-success"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
            />
          </span>
        )}
      </div>
    </motion.div>
  );
}

function ToneDisc({ tone, overlay }: { tone: Tone; overlay: Overlay }) {
  const reduce = useReducedMotion();
  const icons: Record<Exclude<Overlay['kind'], 'success'>, Icon> = {
    already: Checks,
    blocked: Prohibit,
    notFound: Question,
    error: WarningCircle,
  };
  return (
    <motion.span
      className={cn('grid size-28 shrink-0 place-items-center rounded-full sm:size-36 [@media(max-height:520px)]:size-20', disc[tone])}
      initial={reduce ? false : { scale: 0.6 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.04 }}
      aria-hidden
    >
      {overlay.kind === 'success' ? (
        <svg viewBox="0 0 64 64" className="size-16 sm:size-20 [@media(max-height:520px)]:size-12" fill="none">
          <motion.path
            d="M16 33.5 L27.5 45 L49 21"
            stroke="currentColor"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.42, delay: 0.16, ease: easeOutExpo }}
          />
        </svg>
      ) : (
        (() => {
          const Glyph = icons[overlay.kind];
          return <Glyph weight="bold" className="size-16 [@media(max-height:520px)]:size-11" />;
        })()
      )}
    </motion.span>
  );
}

function Content({ overlay, tone }: { overlay: Overlay; tone: Tone }) {
  const eyebrow = (text: string) => <div className={cn('text-micro uppercase', eyebrowTone[tone])}>{text}</div>;
  const headline = (children: ReactNode) => (
    <h1 id="door-result-title" className="text-balance font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[56px] [@media(max-height:520px)]:text-[36px]">
      {children}
    </h1>
  );

  if (overlay.kind === 'success') {
    const a = overlay.attendee;
    return (
      <div className="flex w-full flex-col items-center gap-5" aria-live="assertive">
        <div className="flex flex-col items-center gap-2">
          {eyebrow('Checked in')}
          {headline(<>Welcome, {firstName(a.fullName)}</>)}
        </div>
        <PersonCard attendee={a} />
      </div>
    );
  }

  if (overlay.kind === 'already') {
    const a = overlay.attendee;
    return (
      <div className="flex w-full flex-col items-center gap-5" aria-live="assertive">
        <div className="flex flex-col items-center gap-2">
          {eyebrow('Seen at the door')}
          {headline('Already checked in')}
          <p className="text-title font-normal text-ink-2">
            at <span className="tabular font-semibold text-ink">{fmtTime(a.checkedInAt)}</span>
            {a.checkedInBy ? (
              <>
                {' '}by <span className="font-semibold text-ink">{a.checkedInBy}</span>
              </>
            ) : null}
          </p>
        </div>
        <PersonCard attendee={a} />
        <Callout tone="warning">Coming back in is fine. If this isn’t {firstName(a.fullName)}, send them to the registration desk.</Callout>
      </div>
    );
  }

  if (overlay.kind === 'blocked') {
    const a = overlay.attendee;
    const refusal = entryRefusal(a);
    return (
      <div className="flex w-full flex-col items-center gap-5" aria-live="assertive">
        <div className="flex flex-col items-center gap-2">
          {eyebrow(a.status === 'Waitlisted' ? 'Waitlisted' : 'Cancelled')}
          {headline('Not checked in')}
          <p className="text-balance text-title font-normal text-ink">{refusal?.reason}</p>
        </div>
        <PersonCard attendee={a} />
        {refusal && <Callout tone="danger">{refusal.guidance}</Callout>}
      </div>
    );
  }

  if (overlay.kind === 'notFound') {
    return (
      <div className="flex w-full flex-col items-center gap-3" aria-live="assertive">
        {eyebrow('Not found')}
        {headline(
          <>
            No ticket with code <span className="whitespace-nowrap font-mono text-[0.78em] font-medium tracking-normal">{overlay.code}</span>
          </>,
        )}
        <p className="max-w-sm text-pretty text-body text-ink-2">Check the code on their ticket, or find them by name or email.</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-5" aria-live="assertive">
      <div className="flex flex-col items-center gap-3">
        {eyebrow('Not saved')}
        {headline(overlay.title)}
        <p className="max-w-md text-pretty text-body text-ink-2">{overlay.message}</p>
      </div>
      {overlay.attendee && <PersonCard attendee={overlay.attendee} />}
    </div>
  );
}

function Callout({ tone, children }: { tone: 'warning' | 'danger'; children: ReactNode }) {
  return (
    <p
      className={cn(
        'flex w-full items-start gap-3 rounded-xl px-4 py-3.5 text-left text-body text-ink ring-1 ring-inset',
        tone === 'warning' ? 'bg-warning/[0.12] ring-warning/30' : 'bg-danger/[0.12] ring-danger/30',
      )}
    >
      <SignIn size={20} className={cn('mt-0.5 shrink-0', tone === 'warning' ? 'text-warning' : 'text-danger')} />
      <span>{children}</span>
    </p>
  );
}

function PersonCard({ attendee: a }: { attendee: Attendee }) {
  // Only people going in owe anything at the door; a waitlisted amount isn't due yet.
  const owes = a.status === 'Confirmed' && a.paymentStatus === 'Unpaid' && a.amountDue > 0;
  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl bg-card/85 p-4 text-left ring-1 ring-line backdrop-blur-sm sm:p-5">
      <div className="flex items-center gap-3.5">
        <Avatar name={a.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-title text-ink">{a.fullName}</div>
          <div className="truncate text-ui text-ink-2">{[a.jobTitle, a.company].filter(Boolean).join(' · ') || a.email}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {a.ticketName && <span className="inline-flex h-8 items-center rounded-full bg-ink px-3 text-ui font-semibold text-paper">{a.ticketName}</span>}
        <span className="inline-flex h-8 items-center rounded-full bg-sunken px-3 font-mono text-meta text-ink-2 ring-1 ring-inset ring-line">{a.code}</span>
        {a.source === 'Walk-in' && <span className="inline-flex h-8 items-center rounded-full bg-sunken px-3 text-meta font-medium text-ink-2 ring-1 ring-inset ring-line">Walk-in</span>}
      </div>
      {(a.dietaryNeeds || owes) && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          {a.dietaryNeeds && (
            <div className="flex items-start gap-2.5 text-ui text-ink">
              <ForkKnife size={18} className="mt-px shrink-0 text-ink-2" />
              <span>
                <span className="font-semibold">Dietary needs:</span> {a.dietaryNeeds}
              </span>
            </div>
          )}
          {owes && (
            <div className="flex items-start gap-2.5 text-ui text-warning">
              <CurrencyDollar size={18} className="mt-px shrink-0" />
              <span>
                <span className="font-semibold">{fmtMoney(a.amountDue)} unpaid.</span> <span className="text-ink-2">Point them to the registration desk to pay.</span>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Actions({
  overlay,
  stop,
  onDismiss,
  onRetry,
  onUndo,
  onSearch,
  undoPending,
  continueRef,
}: {
  overlay: Overlay;
  stop: (fn: () => void) => (e: React.MouseEvent) => void;
  onDismiss: () => void;
  onRetry: () => void;
  onUndo: (a: Attendee) => void;
  onSearch: () => void;
  undoPending: boolean;
  continueRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const undo = (a: Attendee) => (
    <Button
      variant="ghost"
      size="lg"
      className="h-14 text-ink-2 hover:bg-ink/[0.06]"
      icon={<ArrowCounterClockwise size={20} />}
      loading={undoPending}
      onClick={stop(() => onUndo(a))}
    >
      Undo check-in
    </Button>
  );

  if (overlay.kind === 'success') {
    return (
      <div className="flex flex-col items-center">
        <button ref={continueRef} type="button" className="sr-only" onClick={stop(onDismiss)}>
          Continue
        </button>
        {undo(overlay.attendee)}
      </div>
    );
  }

  if (overlay.kind === 'already') {
    return (
      <div className="flex w-full flex-col items-center gap-2">
        <Button ref={continueRef} size="xl" variant="inverse" className="w-full sm:w-72" onClick={stop(onDismiss)}>
          Continue
        </Button>
        {undo(overlay.attendee)}
      </div>
    );
  }

  if (overlay.kind === 'notFound') {
    return (
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        <Button ref={continueRef} size="xl" variant="inverse" className="sm:min-w-44" icon={<ArrowClockwise size={20} />} onClick={stop(onRetry)}>
          Retry
        </Button>
        <Button size="xl" variant="secondary" className="sm:min-w-44" icon={<MagnifyingGlass size={20} />} onClick={stop(onSearch)}>
          Search
        </Button>
      </div>
    );
  }

  if (overlay.kind === 'error' && overlay.retry) {
    const retry = overlay.retry;
    return (
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        <Button ref={continueRef} size="xl" variant="inverse" className="sm:min-w-44" icon={<ArrowClockwise size={20} />} onClick={stop(retry)}>
          Try again
        </Button>
        <Button size="xl" variant="secondary" className="sm:min-w-44" onClick={stop(onDismiss)}>
          Dismiss
        </Button>
      </div>
    );
  }

  return (
    <Button ref={continueRef} size="xl" variant="inverse" className="w-full sm:w-72" onClick={stop(onDismiss)}>
      Continue
    </Button>
  );
}
