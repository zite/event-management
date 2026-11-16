import { DoorOpen } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { fmtRelative, fmtTime } from '@project/shared/format';
import { Avatar, EmptyState, ErrorState, Skeleton, cn, easeOutExpo } from '@project/shared/ui';
import { useCheckinStats, type CheckinStats } from './queries';

/** The latest check-ins, newest first. New arrivals slide in at the top. */
export function RecentList({ recent, className }: { recent: CheckinStats['recent']; className?: string }) {
  if (recent.length === 0) {
    return <EmptyState compact icon={DoorOpen} title="No one’s checked in yet" description="Scan a ticket and arrivals show up here." />;
  }
  return (
    <ul className={cn('overflow-hidden rounded-xl border border-line bg-card', className)}>
      <AnimatePresence initial={false}>
        {recent.map(r => (
          <motion.li
            key={r.id}
            layout
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.36, ease: easeOutExpo }}
            className="border-b border-line last:border-b-0"
          >
            <div className="flex min-h-[64px] items-center gap-3 px-4 py-2.5">
              <Avatar name={r.fullName} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-ui font-semibold text-ink">{r.fullName}</div>
                <div className="truncate text-meta text-ink-3">{r.ticketName ?? 'No ticket'}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="tabular text-ui font-semibold text-ink" title={fmtRelative(r.checkedInAt)}>
                  {fmtTime(r.checkedInAt)}
                </div>
                {r.checkedInBy && <div className="max-w-[120px] truncate text-meta text-ink-3">by {r.checkedInBy}</div>}
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

/** The arrivals column on tablets: live from the same stats query as the counter. */
export function RecentPanel({ className }: { className?: string }) {
  const stats = useCheckinStats();
  return (
    <section className={cn('flex min-h-0 flex-col gap-3', className)} aria-label="Latest check-ins">
      <div className="flex shrink-0 items-baseline justify-between">
        <h2 className="text-micro uppercase text-ink-3">Latest check-ins</h2>
        {stats.data && <span className="tabular text-meta text-ink-3">{stats.data.walkIns > 0 ? `${stats.data.walkIns} walk-ins today` : 'Live'}</span>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {stats.isPending ? (
          <div className="overflow-hidden rounded-xl border border-line bg-card" aria-busy aria-label="Loading check-ins">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex h-16 items-center gap-3 border-b border-line px-4 last:border-b-0">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-4 w-14" />
              </div>
            ))}
          </div>
        ) : stats.isError && !stats.data ? (
          <ErrorState error="Check-ins didn’t load." onRetry={() => stats.refetch()} />
        ) : (
          <RecentList recent={stats.data?.recent ?? []} />
        )}
      </div>
    </section>
  );
}
