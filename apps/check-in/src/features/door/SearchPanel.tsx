import { Check, MagnifyingGlass, UserPlus, UsersThree, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDebounce } from 'use-debounce';
import { fmtNumber, fmtTime } from '@project/shared/format';
import { doorOutcome } from '@project/shared/server/checkin-door';
import { Avatar, Badge, Button, EmptyState, ErrorState, Skeleton, Spinner, cn, listItem, listStagger } from '@project/shared/ui';
import { devParam } from '../../lib/dev';
import { useHasRoomForKeyboard } from '../../lib/useMediaQuery';
import { useDoorSearch, type Attendee } from './queries';

/** Looks like a confirmation code someone typed or a keyboard-style scanner sent. */
const looksLikeCode = (q: string) => /^(fw)?[-\s]?[a-z0-9]{6}$/i.test(q.trim()) && /\d/.test(q);

export function SearchPanel({
  onOpen,
  onCheckIn,
  onLookupCode,
  onWalkIn,
  className,
}: {
  onOpen: (a: Attendee) => void;
  onCheckIn: (a: Attendee) => Promise<unknown>;
  onLookupCode: (code: string) => void;
  onWalkIn: (name?: string) => void;
  className?: string;
}) {
  const [q, setQ] = useState(() => devParam('q') ?? '');
  const [debounced] = useDebounce(q.trim(), 200);
  const term = debounced.length >= 2 ? debounced : '';
  const search = useDoorSearch(term);
  const roomy = useHasRoomForKeyboard();
  const data = search.data;
  const typing = q.trim().length >= 2 && (q.trim() !== debounced || search.isFetching);

  const submit = () => {
    const value = q.trim();
    if (!value) return;
    if (looksLikeCode(value)) {
      onLookupCode(value);
      setQ('');
      return;
    }
    const first = data?.results[0];
    if (first && term === value) onOpen(first);
  };

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <SearchField value={q} onChange={setQ} onSubmit={submit} autoFocus={roomy} busy={typing} />

      <div className="-mx-4 mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:-mx-1 sm:px-1">
        {search.isPending ? (
          <RowsSkeleton />
        ) : search.isError && !data ? (
          <ErrorState error="We couldn’t load attendees. Check the connection and try again." onRetry={() => search.refetch()} />
        ) : term && data ? (
          data.results.length === 0 && !search.isPlaceholderData ? (
            <EmptyState
              compact
              icon={UsersThree}
              title={`No one matches “${term}”`}
              description="Check the spelling, or try their email, company or confirmation code."
              action={
                <Button size="xl" variant="secondary" icon={<UserPlus size={20} />} onClick={() => onWalkIn(/[@\d]/.test(term) ? undefined : term)}>
                  Add as walk-in
                </Button>
              }
            />
          ) : (
            <Section title={`${data.results.length === 25 ? 'Top 25' : fmtNumber(data.results.length)} ${data.results.length === 1 ? 'match' : 'matches'}`}>
              <Rows people={data.results} onOpen={onOpen} onCheckIn={onCheckIn} />
            </Section>
          )
        ) : data ? (
          <Suggestions data={data} onOpen={onOpen} onCheckIn={onCheckIn} />
        ) : null}
      </div>
    </div>
  );
}

function SearchField({
  value,
  onChange,
  onSubmit,
  autoFocus,
  busy,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  autoFocus: boolean;
  busy: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <form
      role="search"
      className="relative shrink-0"
      onSubmit={e => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <MagnifyingGlass size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
      <input
        ref={ref}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-label="Search attendees by name, email, company or code"
        placeholder="Name, email, company or code"
        value={value}
        onChange={e => onChange(e.target.value)}
        className={cn(
          'h-14 w-full rounded-xl border border-control bg-card pl-12 pr-14 text-[17px] text-ink placeholder:text-ink-3',
          'transition-[border-color,box-shadow] duration-150 focus:border-accent focus:shadow-focus focus:outline-none',
          '[&::-webkit-search-cancel-button]:appearance-none',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            ref.current?.focus();
          }}
          className="absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-hover hover:text-ink"
          aria-label="Clear search"
        >
          <X size={20} weight="bold" />
        </button>
      )}
      <span className={cn('pointer-events-none absolute inset-x-4 -bottom-px h-0.5 overflow-hidden rounded-full transition-opacity', busy ? 'opacity-100' : 'opacity-0')} aria-hidden>
        <span className="door-indeterminate block h-full w-1/3 rounded-full bg-accent" />
      </span>
    </form>
  );
}

function Suggestions({ data, onOpen, onCheckIn }: { data: NonNullable<ReturnType<typeof useDoorSearch>['data']>; onOpen: (a: Attendee) => void; onCheckIn: (a: Attendee) => Promise<unknown> }) {
  return (
    <div className="flex flex-col gap-6">
      {data.recent.length > 0 && (
        <Section title="Recently checked in">
          <Rows people={data.recent} onOpen={onOpen} onCheckIn={onCheckIn} />
        </Section>
      )}
      <Section title="Arriving" aside={data.toArrive > 0 ? `${fmtNumber(data.toArrive)} still to come` : undefined}>
        {data.arriving.length ? (
          <Rows people={data.arriving} onOpen={onOpen} onCheckIn={onCheckIn} />
        ) : data.recent.length === 0 ? (
          <EmptyState compact icon={UsersThree} title="No attendees yet" description="Confirmed attendees from Event Management show up here." />
        ) : (
          <EmptyState compact icon={UsersThree} title="Everyone’s here" description="Every confirmed attendee has checked in." />
        )}
      </Section>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  return (
    <section>
      <div className="sticky top-0 z-[1] -mx-1 flex items-baseline justify-between bg-paper/95 px-1 pb-2 pt-1 backdrop-blur">
        <h2 className="text-micro uppercase text-ink-3">{title}</h2>
        {aside && <span className="tabular text-meta text-ink-3">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Rows({ people, onOpen, onCheckIn }: { people: Attendee[]; onOpen: (a: Attendee) => void; onCheckIn: (a: Attendee) => Promise<unknown> }) {
  return (
    <motion.ul variants={listStagger} initial="hidden" animate="show" className="overflow-hidden rounded-xl border border-line bg-card">
      {people.map(a => (
        <motion.li key={a.id} variants={listItem} className="border-b border-line last:border-b-0">
          <PersonRow attendee={a} onOpen={onOpen} onCheckIn={onCheckIn} />
        </motion.li>
      ))}
    </motion.ul>
  );
}

function PersonRow({ attendee: a, onOpen, onCheckIn }: { attendee: Attendee; onOpen: (a: Attendee) => void; onCheckIn: (a: Attendee) => Promise<unknown> }) {
  const [pending, setPending] = useState(false);
  const outcome = doorOutcome(a);
  const detail = [a.company, a.ticketName].filter(Boolean).join(' · ');

  const checkIn = async () => {
    setPending(true);
    try {
      await onCheckIn(a);
    } catch {
      // The toast already says why; the row rolls back to its button.
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-[84px] items-center gap-3 pr-3 transition-colors hover:bg-hover/60">
      <button
        type="button"
        onClick={() => onOpen(a)}
        className="flex min-w-0 flex-1 items-center gap-3 self-stretch py-3 pl-3 text-left focus-visible:outline-offset-[-2px] sm:gap-4 sm:pl-4"
        aria-label={`${a.fullName}, ${a.status === 'Confirmed' ? (a.checkedInAt ? 'checked in' : 'not checked in') : a.status.toLowerCase()}. Open`}
      >
        <Avatar name={a.fullName} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-title text-ink">{a.fullName}</span>
          {detail && <span className="block truncate text-ui text-ink-2">{detail}</span>}
          <span className="mt-0.5 block font-mono text-meta text-ink-3">{a.code}</span>
        </span>
      </button>
      <div className="flex shrink-0 items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {outcome === 'already' && !pending ? (
            <motion.span
              key="done"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-success/15 px-3.5 text-ui font-semibold text-success"
            >
              <Check size={16} weight="bold" />
              <span>
                <span className="max-sm:hidden">Checked in </span>
                <span className="tabular">{fmtTime(a.checkedInAt)}</span>
              </span>
            </motion.span>
          ) : outcome === 'ok' || pending ? (
            // One element for idle and pending, so the button doesn't jump while it saves.
            <motion.button
              key="go"
              type="button"
              onClick={pending ? undefined : checkIn}
              aria-busy={pending || undefined}
              aria-disabled={pending || undefined}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.12 } }}
              className="inline-flex h-14 items-center gap-2 rounded-lg bg-ink px-5 text-body font-semibold text-paper transition-colors hover:bg-ink/90 active:translate-y-px aria-busy:cursor-progress"
            >
              {pending ? <Spinner className="size-5" /> : <Check size={20} weight="bold" />}
              Check in
            </motion.button>
          ) : (
            <motion.div key="blocked" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Badge tone={outcome === 'waitlisted' ? 'warning' : 'danger'} dot className="h-9 px-3 text-ui">
                {outcome === 'waitlisted' ? 'Waitlisted' : 'Cancelled'}
              </Badge>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card" aria-busy aria-label="Loading attendees">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex h-[84px] items-center gap-4 border-b border-line px-4 last:border-b-0">
          <Skeleton className="size-12 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-14 w-28 shrink-0 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
