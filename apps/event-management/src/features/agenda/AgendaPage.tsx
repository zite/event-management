import { CalendarBlank, CalendarPlus, DoorOpen, FunnelSimple, Plus, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { fmtDay, plural } from '@project/shared/format';
import { Button, Card, EmptyState, ErrorState, PageHeader, Segmented, Select, Skeleton, Tabs, cn, easeOutExpo, pageEnter } from '@project/shared/ui';
import { setQuery, useRoute } from '../../lib/router';
import { firstFreeSlot, sessionsOnDay } from './layout';
import { useAgenda, type Session } from './queries';
import { RoomsDialog } from './RoomsDialog';
import { ScheduleGrid } from './ScheduleGrid';
import { SessionList } from './SessionList';
import { SessionSheet, type SessionPrefill } from './SessionSheet';
import { zonedToIso } from './time';
import { TRACKS } from './tracks';

type View = 'schedule' | 'list';
type StatusFilter = 'all' | 'Published' | 'Draft';

function AgendaSkeleton() {
  return (
    <div aria-busy aria-label="Loading agenda">
      <div className="flex items-center gap-4 border-b border-line pb-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="ml-auto h-8 w-44" />
      </div>
      <Card className="mt-5 overflow-hidden">
        <div className="flex border-b border-line">
          <div className="w-[76px] shrink-0 border-r border-line" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-1 border-r border-line px-4 py-3 last:border-r-0">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-1.5 h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="relative flex h-[520px]">
          <div className="w-[76px] shrink-0 border-r border-line" />
          {Array.from({ length: 4 }).map((_, col) => (
            <div key={col} className="relative flex-1 border-r border-line last:border-r-0">
              {[0, 1, 2].map(row => (
                <div key={row} className="absolute inset-x-1.5" style={{ top: 20 + row * 150 + col * 18, height: 76 + ((row + col) % 2) * 40 }}>
                  <Skeleton className="size-full" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function AgendaPage() {
  const route = useRoute();
  const q = useAgenda();
  const agenda = q.data;
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [prefill, setPrefill] = useState<Omit<SessionPrefill, 'day'>>({ roomId: null, start: '09:00' });

  const days = agenda?.days ?? [];
  const day = days.includes(route.query.get('day') ?? '') ? route.query.get('day')! : (days[0] ?? '');
  const view: View = route.query.get('view') === 'list' ? 'list' : 'schedule';
  const statusParam = route.query.get('status');
  const status: StatusFilter = statusParam === 'Draft' || statusParam === 'Published' ? statusParam : 'all';
  const track = (TRACKS as readonly string[]).includes(route.query.get('track') ?? '') ? route.query.get('track')! : '';
  const openId = route.query.get('session');

  const counts = useMemo(() => {
    const sessions = agenda?.sessions ?? [];
    return {
      total: sessions.length,
      drafts: sessions.filter(s => s.status === 'Draft').length,
      byDay: new Map(days.map(d => [d, sessionsOnDay(sessions, d).length])),
    };
  }, [agenda, days]);

  const dayAll = useMemo(() => (agenda ? sessionsOnDay(agenda.sessions, day) : []), [agenda, day]);
  const visible = useMemo(() => {
    const matchStatus = (s: Session) => status === 'all' || s.status === status;
    // Breaks and meals frame the day, so the track filter leaves them in the schedule.
    const matchTrack = (s: Session) => !track || s.track === track || (view === 'schedule' && !s.roomId);
    return dayAll.filter(s => matchStatus(s) && matchTrack(s));
  }, [dayAll, status, track, view]);
  const filtered = status !== 'all' || !!track;

  const openSession = (id: string) => setQuery({ session: id });
  const newSession = (p?: Omit<SessionPrefill, 'day'>) => {
    setPrefill(p ?? (agenda ? firstFreeSlot(agenda.sessions, agenda.rooms.map(r => r.id), day) : { roomId: null, start: '09:00' }));
    setQuery({ session: 'new' });
  };

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <PageHeader
        title="Agenda"
        description={
          agenda ? (
            <span className="tabular">
              {plural(counts.total, 'session')} · {plural(agenda.rooms.length, 'room')}
              {counts.drafts ? ` · ${plural(counts.drafts, 'draft')}` : ''}
            </span>
          ) : (
            <Skeleton className="mt-1 h-4 w-56" />
          )
        }
        actions={
          <>
            <Button variant="secondary" icon={<DoorOpen size={18} />} onClick={() => setRoomsOpen(true)} disabled={!agenda}>
              Rooms
            </Button>
            <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={() => newSession()} disabled={!agenda}>
              New session
            </Button>
          </>
        }
      />

      {q.isPending ? (
        <AgendaSkeleton />
      ) : q.isError || !agenda ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="flex flex-col gap-3 border-b border-line lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              className="-mb-px overflow-x-auto border-b-0"
              value={day}
              onChange={d => setQuery({ day: d === days[0] ? null : d })}
              options={days.map(d => ({ value: d, label: fmtDay(zonedToIso(d, '12:00')), count: counts.byDay.get(d) ?? 0 }))}
            />
            <div className="flex flex-wrap items-center gap-2 pb-3 lg:pb-0">
              <Segmented
                value={view}
                onChange={v => setQuery({ view: v === 'list' ? 'list' : null })}
                options={[
                  { value: 'schedule', label: 'Schedule' },
                  { value: 'list', label: 'List' },
                ]}
              />
              <div className="w-[150px]">
                <Select aria-label="Track" value={track} onChange={e => setQuery({ track: e.target.value || null })} className="h-9 text-ui">
                  <option value="">All tracks</option>
                  {TRACKS.map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>
              <Segmented
                value={status}
                onChange={v => setQuery({ status: v === 'all' ? null : v })}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'Published', label: 'Published' },
                  { value: 'Draft', label: 'Draft' },
                ]}
              />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {filtered && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: easeOutExpo }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 pt-4 text-meta text-ink-3">
                  <FunnelSimple size={14} />
                  <span className="tabular">
                    {visible.filter(s => !(view === 'schedule' && !s.roomId && track)).length} of {plural(dayAll.length, 'session')} on {fmtDay(zonedToIso(day, '12:00'))}
                  </span>
                  <Button variant="ghost" size="xs" icon={<X size={12} weight="bold" />} onClick={() => setQuery({ status: null, track: null })}>
                    Clear filters
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-5">
            {counts.total === 0 && agenda.rooms.length === 0 ? (
              <Card>
                <EmptyState
                  icon={CalendarPlus}
                  title="Build the agenda"
                  description="Add the rooms at your venue, then schedule talks, workshops and breaks into them."
                  action={
                    <div className="flex gap-2">
                      <Button icon={<DoorOpen size={16} />} onClick={() => setRoomsOpen(true)}>
                        Add rooms
                      </Button>
                      <Button variant="primary" icon={<Plus size={16} weight="bold" />} onClick={() => newSession()}>
                        New session
                      </Button>
                    </div>
                  }
                />
              </Card>
            ) : visible.length === 0 && (view === 'list' || dayAll.length === 0 || filtered) ? (
              <Card>
                {filtered && dayAll.length > 0 ? (
                  <EmptyState
                    compact
                    icon={FunnelSimple}
                    title="Nothing matches these filters"
                    description={`No ${status === 'all' ? '' : `${status.toLowerCase()} `}${track ? `${track} ` : ''}sessions on ${fmtDay(zonedToIso(day, '12:00'))}.`}
                    action={
                      <Button size="sm" onClick={() => setQuery({ status: null, track: null })}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    compact
                    icon={CalendarBlank}
                    title={`Nothing on ${fmtDay(zonedToIso(day, '12:00'))} yet`}
                    description="Schedule the first session of the day, or click an empty slot in the schedule."
                    action={
                      <Button size="sm" icon={<Plus size={14} weight="bold" />} onClick={() => newSession()}>
                        New session
                      </Button>
                    }
                  />
                )}
              </Card>
            ) : view === 'schedule' ? (
              <ScheduleGrid day={day} rooms={agenda.rooms} sessions={visible} frame={dayAll} onOpen={openSession} onCreate={p => newSession(p)} />
            ) : (
              <SessionList sessions={visible} onOpen={openSession} />
            )}
          </div>

          <p className={cn('mt-3 text-meta text-ink-3', view === 'list' && 'hidden')}>
            Times are venue time. Click an empty slot to schedule a session there.
          </p>

          <SessionSheet
            open={!!openId}
            sessionId={openId && openId !== 'new' ? openId : null}
            prefill={{ day, ...prefill }}
            agenda={agenda}
            onClose={() => setQuery({ session: null })}
          />
          <RoomsDialog open={roomsOpen} onOpenChange={setRoomsOpen} rooms={agenda.rooms} />
        </>
      )}
    </motion.div>
  );
}
