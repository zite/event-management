import { CalendarBlank, CaretDown, Clock, Coffee, Funnel, MapPin } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { EVENT, dayKey, eventDays } from '@project/shared/event';
import { fmtDay, fmtTime, fmtTimeRange } from '@project/shared/format';
import { Avatar, EmptyState, ErrorState, Skeleton, cn, easeOutExpo, springSnappy } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { Container, PageIntro } from '../../components/Section';
import { trackStyle } from '../../lib/tracks';
import { useTitle } from '../../lib/useTitle';
import { useSite, type SiteSession } from '../site/queries';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const inWords = (n: number) => NUMBER_WORDS[n] ?? String(n);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const isQuiet = (s: SiteSession) => s.type === 'Break';

type Slot = { start: string; sessions: SiteSession[] };

function groupBySlot(sessions: SiteSession[]): Slot[] {
  const map = new Map<string, SiteSession[]>();
  for (const s of sessions) {
    const key = s.startsAt ?? 'unscheduled';
    map.set(key, [...(map.get(key) ?? []), s]);
  }
  return Array.from(map, ([start, list]) => ({ start, sessions: list }));
}

export function AgendaPage() {
  useTitle('Agenda');
  const site = useSite();
  const search = useSearch({ from: '/_app/agenda' });
  const navigate = useNavigate();
  const days = eventDays();
  const sessions = site.data?.sessions ?? [];

  const focusId = search.session ?? null;
  const focusDay = focusId ? sessions.find(s => s.id === focusId)?.startsAt : null;
  const day = search.day ?? (focusDay ? dayKey(focusDay) : days[0]);
  const activeTracks = search.track == null ? [] : [search.track].flat();

  const tracks = useMemo(
    () => Array.from(new Set(sessions.filter(s => !isQuiet(s)).map(s => s.track).filter((t): t is string => !!t))),
    [sessions],
  );

  const daySessions = sessions.filter(s => s.startsAt && dayKey(s.startsAt) === day);
  const visible = daySessions.filter(s => isQuiet(s) || activeTracks.length === 0 || (s.track && activeTracks.includes(s.track)));
  const slots = groupBySlot(visible);
  const filteredOut = daySessions.filter(s => !isQuiet(s)).length > 0 && visible.every(isQuiet);

  const update = (patch: { day?: string; tracks?: string[] }) => {
    navigate({
      to: '/agenda',
      search: prev => {
        const { session: _session, ...rest } = prev;
        return {
          ...rest,
          ...(patch.day ? { day: patch.day } : {}),
          ...(patch.tracks ? { track: patch.tracks.length ? patch.tracks : undefined } : {}),
        };
      },
      replace: true,
    });
  };

  const toggleTrack = (t: string) =>
    update({ tracks: activeTracks.includes(t) ? activeTracks.filter(x => x !== t) : [...activeTracks, t] });

  const rooms = site.data?.stats.rooms ?? 0;

  return (
    <>
      <PageIntro
        eyebrow="Agenda"
        title={
          site.data ? (
            <>
              {capital(inWords(days.length))} days, <Serif>{inWords(rooms)} rooms</Serif>
            </>
          ) : (
            <>
              The <Serif>program</Serif>
            </>
          )
        }
        description={`Every session at ${EVENT.venue.name}. Times are in ${EVENT.timezoneLabel}. Open a session to read what it’s about.`}
      />

      <div className="sticky top-[60px] z-30 border-y border-line bg-paper/85 backdrop-blur-xl backdrop-saturate-150">
        <Container className="flex flex-col gap-2.5 py-2.5 md:flex-row md:items-center md:justify-between md:py-3">
          <div role="tablist" aria-label="Day" className="flex gap-1">
            {days.map((d, i) => {
              const active = d === day;
              return (
                <button
                  key={d}
                  role="tab"
                  aria-selected={active}
                  onClick={() => update({ day: d })}
                  className={cn(
                    'relative flex h-10 items-center gap-2 rounded-full px-4 text-ui font-semibold transition-colors sm:h-11',
                    active ? 'text-paper' : 'text-ink-2 hover:bg-hover hover:text-ink',
                  )}
                >
                  {active && <motion.span layoutId="agenda-day" transition={springSnappy} className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative">Day {i + 1}</span>
                  <span className={cn('relative font-normal', active ? 'text-line-strong' : 'text-ink-3')}>{fmtDay(`${d}T12:00:00Z`)}</span>
                </button>
              );
            })}
          </div>

          {tracks.length > 0 && (
            <div className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-0.5 md:mx-0 md:px-0" aria-label="Filter by track">
              <Funnel size={16} className="hidden shrink-0 text-ink-3 md:block" aria-hidden />
              <button
                onClick={() => update({ tracks: [] })}
                aria-pressed={activeTracks.length === 0}
                className={cn(
                  'h-8 shrink-0 rounded-full border px-3 text-ui font-semibold transition-colors',
                  activeTracks.length === 0 ? 'border-ink bg-ink text-paper' : 'border-line-strong text-ink-2 hover:bg-hover',
                )}
              >
                All tracks
              </button>
              {tracks.map(t => {
                const on = activeTracks.includes(t);
                return (
                  <button
                    key={t}
                    onClick={() => toggleTrack(t)}
                    aria-pressed={on}
                    className={cn(
                      'flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-ui font-semibold transition-colors',
                      on ? 'border-ink bg-ink text-paper' : 'border-line-strong text-ink-2 hover:bg-hover',
                    )}
                  >
                    <span className={cn('size-2 rounded-full', trackStyle(t).dot)} aria-hidden />
                    {t}
                  </button>
                );
              })}
            </div>
          )}
        </Container>
      </div>

      <Container className="pb-24 pt-6 sm:pt-10">
        {site.isPending ? (
          <AgendaSkeleton />
        ) : site.isError ? (
          <ErrorState title="The agenda didn’t load" error={site.error} onRetry={() => site.refetch()} />
        ) : daySessions.length === 0 ? (
          <EmptyState icon={CalendarBlank} title="Nothing published for this day yet" description="The program is still coming together. Check back soon." />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.ol
              key={`${day}-${activeTracks.join(',')}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.35, ease: easeOutExpo }}
              className="flex flex-col"
            >
              {slots.map(slot => (
                <SlotRow key={slot.start} slot={slot} focusId={focusId} />
              ))}
              {filteredOut && (
                <li className="py-10 text-center text-ui text-ink-2">
                  No {activeTracks.join(' or ')} sessions on this day.{' '}
                  <button className="font-semibold text-accent underline-offset-4 hover:underline" onClick={() => update({ tracks: [] })}>
                    Show all tracks
                  </button>
                </li>
              )}
            </motion.ol>
          </AnimatePresence>
        )}
      </Container>
    </>
  );
}

function SlotRow({ slot, focusId }: { slot: Slot; focusId: string | null }) {
  const time = fmtTime(slot.start);
  const [clock, meridiem] = time.split(' ');
  const quiet = slot.sessions.every(isQuiet);
  return (
    <li className="grid gap-3 border-t border-line py-5 first:border-t-0 sm:grid-cols-[132px_1fr] sm:gap-8 sm:py-7">
      <div className="flex items-baseline gap-2 sm:sticky sm:top-[148px] sm:block sm:self-start sm:pt-1">
        <div className="tabular font-display text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-[28px]">{clock}</div>
        <div className="text-meta text-ink-3 sm:mt-1.5">
          {meridiem} {EVENT.timezoneLabel}
        </div>
      </div>
      {quiet ? (
        <div className="flex flex-col gap-2">
          {slot.sessions.map(s => (
            <div key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-dashed border-line-strong px-5 py-4">
              <span className="flex items-center gap-2.5 text-ui font-semibold text-ink-2">
                <Coffee size={18} className="text-ink-3" />
                {s.title}
              </span>
              <span className="tabular text-meta text-ink-3">{fmtTimeRange(s.startsAt, s.endsAt)}</span>
              {s.roomName && <span className="text-meta text-ink-3">{s.roomName}</span>}
            </div>
          ))}
        </div>
      ) : (
        <div className={cn('grid items-start gap-3', slot.sessions.length > 1 && 'md:grid-cols-2', slot.sessions.length > 2 && 'xl:grid-cols-3')}>
          {slot.sessions.map(s =>
            isQuiet(s) ? null : <SessionCard key={s.id} session={s} defaultOpen={s.id === focusId} wide={slot.sessions.length === 1} />,
          )}
        </div>
      )}
    </li>
  );
}

function SessionCard({ session: s, defaultOpen, wide }: { session: SiteSession; defaultOpen: boolean; wide: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const track = trackStyle(s.track);
  const bodyId = `session-${s.id}`;

  useEffect(() => {
    if (defaultOpen) document.getElementById(`card-${s.id}`)?.scrollIntoView({ block: 'center' });
  }, [defaultOpen, s.id]);

  return (
    <article
      id={`card-${s.id}`}
      className={cn(
        'relative overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-200',
        open ? 'border-line-strong shadow-raised' : 'border-line hover:border-line-strong',
      )}
    >
      <span className={cn('absolute inset-y-0 left-0 w-[3px]', track.rule)} aria-hidden />
      <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(o => !o)} className="block w-full p-5 pl-6 text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro uppercase text-ink-3">
            {s.type && <span className="text-ink-2">{s.type}</span>}
            {s.type && s.track && <span aria-hidden>·</span>}
            {s.track && (
              <span className="flex items-center gap-1.5">
                <span className={cn('size-1.5 rounded-full', track.dot)} aria-hidden />
                {s.track}
              </span>
            )}
          </div>
          <CaretDown size={16} className={cn('mt-px shrink-0 text-ink-3 transition-transform duration-300 ease-out-expo', open && 'rotate-180')} aria-hidden />
        </div>
        <h3 className="mt-2.5 text-balance font-display text-[19px] font-semibold leading-[1.22] tracking-[-0.02em] text-ink">{s.title}</h3>
        {wide && s.description && !open && <p className="mt-1.5 hidden max-w-2xl truncate text-ui text-ink-2 md:block">{s.description}</p>}
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-meta text-ink-2">
          <span className="tabular flex items-center gap-1.5">
            <Clock size={14} className="text-ink-3" />
            {fmtTimeRange(s.startsAt, s.endsAt)}
          </span>
          {s.roomName && (
            <span className="flex items-center gap-1.5">
              <MapPin size={14} className="text-ink-3" />
              {s.roomName}
            </span>
          )}
        </div>
        {s.speakers.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {s.speakers.map(sp => (
              <span key={sp.id} className="flex min-w-0 items-center gap-2">
                <Avatar name={sp.fullName} src={sp.headshot} size="sm" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-ui font-semibold text-ink">{sp.fullName}</span>
                  {s.speakers.length === 1 && sp.company && <span className="block truncate text-meta text-ink-3">{sp.company}</span>}
                </span>
              </span>
            ))}
          </div>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={bodyId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.34, ease: easeOutExpo }}
            className="overflow-hidden"
          >
            <div className="border-t border-line px-6 pb-5 pt-4">
              <p className="text-pretty text-ui text-ink-2">{s.description || 'Details coming soon.'}</p>
              {s.speakers.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                  {s.speakers.map(sp => (
                    <Link key={sp.id} to="/speakers/$id" params={{ id: sp.id }} className="text-ui font-semibold text-accent underline-offset-4 hover:underline">
                      About {sp.fullName.split(' ')[0]}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

function AgendaSkeleton() {
  return (
    <div className="flex flex-col" aria-busy aria-label="Loading the agenda">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="grid gap-3 border-t border-line py-6 first:border-t-0 sm:grid-cols-[132px_1fr] sm:gap-8">
          <div>
            <Skeleton className="h-7 w-16" />
            <Skeleton className="mt-2 h-3.5 w-10" />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: i % 2 ? 1 : 2 }).map((__, j) => (
              <div key={j} className="rounded-xl border border-line bg-card p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-5 w-4/5" />
                <Skeleton className="mt-3 h-3.5 w-1/3" />
                <div className="mt-4 flex items-center gap-2">
                  <Skeleton className="size-7 rounded-full" />
                  <Skeleton className="h-3.5 w-28" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
