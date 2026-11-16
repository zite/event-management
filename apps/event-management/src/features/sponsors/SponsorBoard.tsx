import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { EnvelopeSimple, IdentificationBadge } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { fmtMoney, fmtMoneyCompact, plural } from '@project/shared/format';
import { Badge, Wordmark, cn, easeOutExpo } from '@project/shared/ui';
import { STATUSES, type Sponsor, type SponsorStatus } from './queries';
import { TierBadge } from './TierBadge';

const COLUMN_HINT: Record<SponsorStatus, string> = {
  Prospect: 'In conversation',
  Committed: 'Signed, not paid',
  Paid: 'Money received',
};

/** Arrow keys jump a picked-up card to the previous or next column. */
const columnJump: KeyboardCoordinateGetter = (event, { context, currentCoordinates }) => {
  const forward = event.code === 'ArrowRight' || event.code === 'ArrowDown';
  const back = event.code === 'ArrowLeft' || event.code === 'ArrowUp';
  if (!forward && !back) return undefined;
  event.preventDefault();
  const columns = STATUSES.map(s => context.droppableRects.get(s)).filter((r): r is NonNullable<typeof r> => !!r);
  const current = context.over ? STATUSES.indexOf(context.over.id as SponsorStatus) : -1;
  const from = current === -1 ? STATUSES.indexOf((context.active?.data.current as { status?: SponsorStatus } | undefined)?.status ?? 'Prospect') : current;
  const next = columns[Math.max(0, Math.min(columns.length - 1, from + (forward ? 1 : -1)))];
  if (!next) return currentCoordinates;
  return { x: next.left + 12, y: next.top + 52 };
};

const collisions: CollisionDetection = args => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

export function SponsorCardBody({ s, lifted }: { s: Sponsor; lifted?: boolean }) {
  const inquiry = s.source === 'Website inquiry';
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-line bg-card p-4 text-left shadow-hairline',
        lifted && 'rotate-[1.5deg] scale-[1.02] border-line-strong shadow-pop',
      )}
    >
      <div className="flex h-10 min-w-0 items-center text-[22px] text-ink">
        <Wordmark name={s.companyName} logo={s.logo} className={cn(s.logo ? 'h-full w-auto object-left' : 'truncate')} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <TierBadge tier={s.tier} />
        {inquiry && (
          <Badge tone="info" icon={<EnvelopeSimple size={12} weight="bold" />}>
            Website inquiry
          </Badge>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="tabular font-display text-title font-semibold text-ink">{fmtMoney(s.amount)}</span>
        {s.boothNumber ? (
          <span className="font-mono text-meta font-medium text-ink-2" title="Booth">
            {s.boothNumber}
          </span>
        ) : (
          <span className="text-meta text-ink-3">No booth</span>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-meta">
        <span className="min-w-0 truncate text-ink-2">{s.contactName || 'No contact yet'}</span>
        <span className={cn('tabular inline-flex shrink-0 items-center gap-1', s.passesUsed > s.staffPasses ? 'font-semibold text-warning' : 'text-ink-3')}>
          <IdentificationBadge size={14} />
          {s.passesUsed}/{s.staffPasses}
        </span>
      </div>
    </div>
  );
}

function DraggableCard({ s, index, onOpen }: { s: Sponsor; index: number; onOpen: (id: string) => void }) {
  const reduce = useReducedMotion();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: s.id, data: { status: s.status } });
  return (
    <motion.li
      layout={reduce ? false : 'position'}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.03, 0.3), ease: easeOutExpo, layout: { duration: 0.3, ease: easeOutExpo } }}
    >
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${s.companyName}, ${s.tier ?? 'no tier'}, ${fmtMoney(s.amount)}. Press Enter to open, Space to move.`}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          listeners?.onKeyDown?.(e);
          if (e.key === 'Enter' && !isDragging) onOpen(s.id);
        }}
        onClick={() => onOpen(s.id)}
        className={cn(
          'cursor-grab touch-none rounded-lg transition-[opacity,box-shadow,transform] duration-200 ease-out-expo hover:-translate-y-0.5 hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none active:cursor-grabbing',
          isDragging && 'opacity-40',
        )}
      >
        <SponsorCardBody s={s} />
      </div>
    </motion.li>
  );
}

function Column({ status, sponsors, onOpen, inquiries }: { status: SponsorStatus; sponsors: Sponsor[]; onOpen: (id: string) => void; inquiries: number }) {
  const { setNodeRef, isOver, active } = useDroppable({ id: status });
  const total = sponsors.reduce((sum, s) => sum + s.amount, 0);
  const fromElsewhere = !!active && (active.data.current as { status?: SponsorStatus } | undefined)?.status !== status;
  return (
    <section
      ref={setNodeRef}
      aria-label={`${status}: ${plural(sponsors.length, 'sponsor')}, ${fmtMoney(total)}`}
      className={cn(
        'flex min-h-[220px] flex-col rounded-xl border bg-sunken/50 p-3 transition-[background-color,border-color,box-shadow] duration-200',
        isOver && fromElsewhere ? 'border-accent/40 bg-accent/[0.04] shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.25)]' : 'border-line',
      )}
    >
      <header className="flex items-start justify-between gap-3 px-1.5 pb-3 pt-1">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-ui font-semibold text-ink">
            {status}
            <span className="tabular rounded-full bg-card px-1.5 text-meta font-semibold text-ink-2 ring-1 ring-inset ring-line">{sponsors.length}</span>
            {inquiries > 0 && (
              <Badge tone="info" icon={<EnvelopeSimple size={12} weight="bold" />} className="h-5 px-2 text-[11px]">
                {inquiries} new {inquiries === 1 ? 'inquiry' : 'inquiries'}
              </Badge>
            )}
          </h2>
          <p className="text-meta text-ink-3">{COLUMN_HINT[status]}</p>
        </div>
        <span className="tabular shrink-0 font-display text-title font-semibold text-ink">{fmtMoneyCompact(total)}</span>
      </header>
      <ul className="flex flex-1 flex-col gap-2.5">
        {sponsors.map((s, i) => (
          <DraggableCard key={s.id} s={s} index={i} onOpen={onOpen} />
        ))}
        {sponsors.length === 0 && (
          <li className="grid flex-1 place-items-center rounded-lg border border-dashed border-line-strong px-4 py-8 text-center text-meta text-ink-3">
            {active ? `Drop here to mark ${status.toLowerCase()}` : `Drag a sponsor here when it’s ${status === 'Prospect' ? 'a lead' : status.toLowerCase()}`}
          </li>
        )}
      </ul>
    </section>
  );
}

export function SponsorBoard({ sponsors, onMove, onOpen }: { sponsors: Sponsor[]; onMove: (id: string, status: SponsorStatus) => void; onOpen: (id: string) => void }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnJump, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] } }),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = sponsors.find(s => s.id === activeId) ?? null;

  const columns = useMemo(() => {
    const by = (status: SponsorStatus) => sponsors.filter(s => s.status === status);
    const prospects = by('Prospect').sort((a, b) => {
      const ai = a.source === 'Website inquiry' ? 0 : 1;
      const bi = b.source === 'Website inquiry' ? 0 : 1;
      return ai - bi || (ai === 0 ? (b.createdAt ?? '').localeCompare(a.createdAt ?? '') : 0);
    });
    return { Prospect: prospects, Committed: by('Committed'), Paid: by('Paid') } as Record<SponsorStatus, Sponsor[]>;
  }, [sponsors]);

  const nameOf = (id: string | number) => sponsors.find(s => s.id === id)?.companyName ?? 'Sponsor';

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={(e: DragEndEvent) => {
        setActiveId(null);
        const to = e.over?.id as SponsorStatus | undefined;
        const from = (e.active.data.current as { status?: SponsorStatus } | undefined)?.status;
        if (to && STATUSES.includes(to) && to !== from) onMove(String(e.active.id), to);
      }}
      accessibility={{
        screenReaderInstructions: { draggable: 'Press Space to pick up a sponsor. Use the arrow keys to move it between Prospect, Committed and Paid, then press Space again to drop it. Press Escape to cancel.' },
        announcements: {
          onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}.`,
          onDragOver: ({ active: a, over }) => (over ? `${nameOf(a.id)} is over ${over.id}.` : `${nameOf(a.id)} is not over a column.`),
          onDragEnd: ({ active: a, over }) => (over ? `${nameOf(a.id)} moved to ${over.id}.` : `${nameOf(a.id)} was dropped back where it was.`),
          onDragCancel: ({ active: a }) => `Moving ${nameOf(a.id)} was cancelled.`,
        },
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        {STATUSES.map(status => (
          <Column
            key={status}
            status={status}
            sponsors={columns[status]}
            onOpen={onOpen}
            inquiries={status === 'Prospect' ? columns.Prospect.filter(s => s.source === 'Website inquiry').length : 0}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{active ? <SponsorCardBody s={active} lifted /> : null}</DragOverlay>
    </DndContext>
  );
}
