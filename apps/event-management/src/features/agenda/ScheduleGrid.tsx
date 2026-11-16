import { Coffee, Plus, UsersThree, Warning } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { dayKey } from '@project/shared/event';
import { fmtNumber, fmtTime, fmtTimeRange } from '@project/shared/format';
import { AvatarStack, Card, Tooltip, cn, easeOutExpo } from '@project/shared/ui';
import { layoutDay, type Placed } from './layout';
import type { Room, Session } from './queries';
import { clockLabel, hhmm, minuteOfDay, zonedToIso } from './time';
import { styleForTrack } from './tracks';

/** 30 minutes ≈ 56px. */
const PX_PER_MIN = 56 / 30;
const PAD = 14;
const GUTTER = 76;
const COL_MIN = 216;

const y = (minute: number, startMin: number) => PAD + (minute - startMin) * PX_PER_MIN;

function useNowMinute(day: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return dayKey(now.toISOString()) === day ? minuteOfDay(now.toISOString()) : null;
}

function clashText(p: Placed) {
  if (!p.clashes.length) return null;
  return (
    <span className="flex flex-col gap-1">
      <span className="font-semibold">Overlaps in this room with</span>
      {p.clashes.map(c => (
        <span key={c.id}>
          {c.title} · {fmtTimeRange(c.startsAt, c.endsAt)}
        </span>
      ))}
    </span>
  );
}

function SessionBlock({ p, startMin, index, onOpen }: { p: Placed; startMin: number; index: number; onOpen: (id: string) => void }) {
  const reduce = useReducedMotion();
  const s = p.session;
  const top = y(p.start, startMin);
  const height = Math.max(26, (p.end - p.start) * PX_PER_MIN - 4);
  const ts = styleForTrack(s.track);
  const tight = height < 52;
  const roomy = height >= 116;
  const draft = s.status === 'Draft';
  const width = 100 / p.lanes;

  return (
    <motion.button
      type="button"
      onClick={() => onOpen(s.id)}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.022, 0.4), ease: easeOutExpo }}
      whileHover={reduce ? undefined : { y: -1 }}
      style={{ top: top + 2, height, left: `calc(${p.lane * width}% + 4px)`, width: `calc(${width}% - 8px)` }}
      className={cn(
        'group absolute z-[3] flex flex-col overflow-hidden rounded-md border bg-card text-left transition-shadow duration-200 ease-out-expo',
        'before:absolute before:inset-y-0 before:left-0 before:w-[3px] hover:z-[5] hover:shadow-raised focus-visible:z-[5] focus-visible:shadow-focus focus-visible:outline-none',
        ts.rule,
        draft ? 'border-dashed border-line-strong' : 'border-line',
        p.clashes.length > 0 && 'border-warning/60',
      )}
      aria-label={`${s.title}, ${fmtTimeRange(s.startsAt, s.endsAt)}${draft ? ', draft' : ''}`}
    >
      <span className={cn('pointer-events-none absolute inset-0', ts.wash)} aria-hidden />
      <span className={cn('relative flex min-h-0 flex-1 flex-col pl-3.5 pr-2.5', tight ? 'justify-center py-1' : 'gap-1 py-2')}>
        <span className="flex items-start gap-1.5">
          <span
            className={cn(
              'min-w-0 flex-1 text-ui font-semibold leading-[18px] text-ink',
              tight ? 'truncate' : 'line-clamp-2',
            )}
          >
            {s.title}
            {tight && <span className="ml-2 font-normal text-ink-3">{fmtTime(s.startsAt)}</span>}
          </span>
          {(draft || p.clashes.length > 0) && (
            <span className="flex shrink-0 items-center gap-1">
              {draft && (
                <span className="inline-flex h-5 items-center rounded-full bg-ink/[0.06] px-1.5 text-[11px] font-semibold text-ink-2">Draft</span>
              )}
              {p.clashes.length > 0 && (
                <Tooltip content={clashText(p)}>
                  <span className="grid size-5 place-items-center rounded-full bg-warning/10 text-warning" aria-label="Overlaps another session in this room">
                    <Warning size={12} weight="bold" />
                  </span>
                </Tooltip>
              )}
            </span>
          )}
        </span>
        {!tight && (
          <span className="flex min-w-0 items-center gap-1.5 text-meta text-ink-3">
            <span className="tabular shrink-0">{fmtTimeRange(s.startsAt, s.endsAt)}</span>
            <span aria-hidden>·</span>
            <span className={cn('size-1.5 shrink-0 rounded-full', ts.dot)} aria-hidden />
            <span className="min-w-0 truncate">{s.track ?? 'General'}</span>
            {!roomy && s.speakers.length > 0 && (
              <span className="ml-auto shrink-0 pl-1">
                <AvatarStack people={s.speakers.map(sp => ({ name: sp.fullName, src: sp.headshot }))} size="xs" max={3} />
              </span>
            )}
          </span>
        )}
        {roomy && s.speakers.length > 0 && (
          <span className="mt-auto flex min-w-0 items-center gap-2 pt-1">
            <AvatarStack people={s.speakers.map(sp => ({ name: sp.fullName, src: sp.headshot }))} size="xs" max={3} />
            <span className="truncate text-meta text-ink-2">
              {s.speakers.length === 1 ? s.speakers[0].fullName : `${s.speakers[0].fullName.split(' ')[0]} + ${s.speakers.length - 1}`}
            </span>
          </span>
        )}
      </span>
    </motion.button>
  );
}

function Band({ p, startMin, index, onOpen }: { p: Placed; startMin: number; index: number; onOpen: (id: string) => void }) {
  const reduce = useReducedMotion();
  const s = p.session;
  const top = y(p.start, startMin);
  const height = Math.max(26, (p.end - p.start) * PX_PER_MIN - 4);
  const Icon = s.type === 'Networking' ? UsersThree : Coffee;
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(s.id)}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.022, 0.4), ease: easeOutExpo }}
      style={{
        top: top + 2,
        height,
        backgroundImage: 'repeating-linear-gradient(-45deg, rgb(var(--line) / 0.55) 0 1px, transparent 1px 9px)',
      }}
      className={cn(
        'absolute inset-x-1 z-[2] flex items-start rounded-md border bg-sunken/80 px-3.5 text-left transition-colors hover:bg-pressed/80',
        'focus-visible:shadow-focus focus-visible:outline-none',
        height < 44 ? 'items-center' : 'py-2',
        s.status === 'Draft' ? 'border-dashed border-line-strong' : 'border-line',
      )}
    >
      {/* Sticky so the label stays in view when the grid scrolls sideways on small screens. */}
      <span className="sticky flex min-w-0 items-center gap-2.5" style={{ left: GUTTER + 14 }}>
        <Icon size={16} className="shrink-0 text-ink-3" />
        <span className="min-w-0 truncate text-ui font-semibold text-ink-2">{s.title}</span>
        <span className="tabular shrink-0 text-meta text-ink-3">{fmtTimeRange(s.startsAt, s.endsAt)}</span>
        {s.status === 'Draft' && <span className="inline-flex h-5 items-center rounded-full bg-ink/[0.06] px-1.5 text-[11px] font-semibold text-ink-2">Draft</span>}
      </span>
    </motion.button>
  );
}

export function ScheduleGrid({
  day,
  rooms,
  sessions,
  frame,
  onOpen,
  onCreate,
}: {
  day: string;
  rooms: Room[];
  sessions: Session[];
  frame: Session[];
  onOpen: (id: string) => void;
  onCreate: (prefill: { roomId: string | null; start: string }) => void;
}) {
  const roomIds = rooms.map(r => r.id);
  const layout = useMemo(() => layoutDay(sessions, roomIds, frame), [sessions, frame, roomIds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const { startMin, endMin } = layout;
  const height = PAD * 2 + (endMin - startMin) * PX_PER_MIN;
  const slots = useMemo(() => {
    const out: number[] = [];
    for (let m = startMin; m <= endMin; m += 30) out.push(m);
    return out;
  }, [startMin, endMin]);
  const nowMinute = useNowMinute(day);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<{ roomId: string; minute: number } | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [day]);

  const columns = rooms.length ? rooms : [{ id: '__none', name: 'No rooms yet', capacity: 0, floor: '', notes: '', sortOrder: 0, sessionCount: 0 }];
  let blockIndex = 0;

  const slotFromEvent = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const minute = startMin + Math.floor((e.clientY - rect.top - PAD) / PX_PER_MIN / 30) * 30;
    return Math.max(startMin, Math.min(endMin - 30, minute));
  };

  return (
    <Card className="overflow-hidden">
      <div ref={scrollRef} className="relative max-h-[max(560px,calc(100dvh-250px))] overflow-auto overscroll-x-contain">
        <div className="relative" style={{ minWidth: GUTTER + columns.length * COL_MIN }}>
          <div className="sticky top-0 z-30 flex border-b border-line bg-card/95 backdrop-blur-sm">
            <div className="sticky left-0 z-10 flex shrink-0 items-end border-r border-line bg-card px-3 pb-2.5" style={{ width: GUTTER }}>
              <span className="text-micro uppercase text-ink-3">PT</span>
            </div>
            {columns.map(r => (
              <div key={r.id} className="min-w-0 flex-1 border-r border-line px-4 py-3 last:border-r-0" style={{ minWidth: COL_MIN }}>
                <div className="truncate text-ui font-semibold text-ink">{r.name}</div>
                <div className="tabular truncate text-meta text-ink-3">
                  {r.capacity ? `${fmtNumber(r.capacity)} seats` : 'Capacity not set'}
                  {r.floor ? ` · ${r.floor}` : ''}
                </div>
              </div>
            ))}
          </div>

          <div className="relative flex" style={{ height }}>
            <div className="sticky left-0 z-20 shrink-0 border-r border-line bg-card" style={{ width: GUTTER }} aria-hidden>
              {slots.map(m => (
                <span
                  key={m}
                  className={cn(
                    'tabular absolute right-2.5 -translate-y-1/2 whitespace-nowrap text-right',
                    m % 60 === 0 ? 'text-meta font-medium text-ink-2' : 'text-[11px] text-ink-3',
                  )}
                  style={{ top: y(m, startMin) }}
                >
                  {fmtTime(zonedToIso(day, hhmm(m))) || clockLabel(m)}
                </span>
              ))}
              {nowMinute !== null && nowMinute >= startMin && nowMinute <= endMin && (
                <span className="absolute right-0 size-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-accent" style={{ top: y(nowMinute, startMin) }} />
              )}
            </div>

            <div key={day} className="relative flex flex-1">
              <div className="pointer-events-none absolute inset-0" aria-hidden>
                {slots.map(m => (
                  <span
                    key={m}
                    className={cn('absolute inset-x-0 border-t', m % 60 === 0 ? 'border-line' : 'border-dashed border-line/70')}
                    style={{ top: y(m, startMin) }}
                  />
                ))}
              </div>

              {columns.map(r => (
                <div
                  key={r.id}
                  className="relative min-w-0 flex-1 border-r border-line last:border-r-0"
                  style={{ minWidth: COL_MIN }}
                  onMouseMove={e => {
                    if (r.id === '__none') return;
                    const target = e.target as HTMLElement;
                    if (target !== e.currentTarget && !target.closest('[data-ghost]')) return setGhost(null);
                    const minute = slotFromEvent(e);
                    setGhost(g => (g?.roomId === r.id && g.minute === minute ? g : { roomId: r.id, minute }));
                  }}
                  onMouseLeave={() => setGhost(null)}
                >
                  {ghost?.roomId === r.id && (
                    <button
                      type="button"
                      data-ghost
                      onClick={() => onCreate({ roomId: r.id, start: hhmm(ghost.minute) })}
                      className="absolute inset-x-1 z-[1] flex items-center gap-1.5 rounded-md border border-dashed border-line-strong bg-card/70 px-3 text-meta font-semibold text-ink-3 animate-fade-in"
                      style={{ top: y(ghost.minute, startMin) + 2, height: 30 * PX_PER_MIN - 4 }}
                      tabIndex={-1}
                    >
                      <Plus size={14} weight="bold" />
                      <span className="tabular">{clockLabel(ghost.minute)}</span>
                    </button>
                  )}
                  {(layout.byRoom.get(r.id) ?? []).map(p => (
                    <SessionBlock key={p.session.id} p={p} startMin={startMin} index={blockIndex++} onOpen={onOpen} />
                  ))}
                </div>
              ))}

              <div className="pointer-events-none absolute inset-0">
                <div className="pointer-events-auto">
                  {layout.bands.map(p => (
                    <Band key={p.session.id} p={p} startMin={startMin} index={blockIndex++} onOpen={onOpen} />
                  ))}
                </div>
              </div>

              {nowMinute !== null && nowMinute >= startMin && nowMinute <= endMin && (
                <div className="pointer-events-none absolute inset-x-0 z-[4] h-px bg-accent" style={{ top: y(nowMinute, startMin) }} aria-label="Now" />
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
