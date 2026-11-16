import { EVENT } from '@project/shared/event';
import { fmtNumber, fmtTime, pct } from '@project/shared/format';
import { AnimatedNumber, ErrorState, Sheet, Skeleton, cn } from '@project/shared/ui';
import { ArrivalMeter } from '../../components/ArrivalMeter';
import { RecentList } from './RecentList';
import { useCheckinStats } from './queries';

export function StatsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const stats = useCheckinStats();
  const s = stats.data;
  const updated = stats.dataUpdatedAt ? fmtTime(new Date(stats.dataUpdatedAt).toISOString()) : '';

  return (
    <Sheet open={open} onOpenChange={onOpenChange} eyebrow={EVENT.name} title="Arrivals">
      {stats.isPending ? (
        <StatsSkeleton />
      ) : stats.isError && !s ? (
        <ErrorState error="The numbers didn’t load. Check the connection and try again." onRetry={() => stats.refetch()} />
      ) : s ? (
        <div className="flex flex-col gap-8 p-5 sm:p-6">
          <section className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-4">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-display-xl font-semibold text-ink">
                  <AnimatedNumber value={s.checkedIn} />
                </span>
                <span className="tabular font-display text-display-sm text-ink-3">/ {fmtNumber(s.confirmed)}</span>
              </div>
              <span className="tabular pb-1.5 font-display text-display-sm font-semibold text-success">{pct(s.checkedIn, s.confirmed)}%</span>
            </div>
            <ArrivalMeter checkedIn={s.checkedIn} confirmed={s.confirmed} className="h-2.5" />
            <p className="text-meta text-ink-3">Confirmed attendees checked in · updated {updated}, refreshes every 15 seconds</p>
          </section>

          <section className="grid grid-cols-3 overflow-hidden rounded-lg border border-line bg-card">
            {[
              { label: 'Checked in', value: s.checkedIn },
              { label: 'To arrive', value: Math.max(0, s.confirmed - s.checkedIn) },
              { label: 'Walk-ins today', value: s.walkIns },
            ].map((x, i) => (
              <div key={x.label} className={cn('flex flex-col justify-between gap-1 px-4 py-4', i > 0 && 'border-l border-line')}>
                <span className="text-micro uppercase text-ink-3">{x.label}</span>
                <span className="tabular font-display text-display-sm font-semibold text-ink">{fmtNumber(x.value)}</span>
              </div>
            ))}
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="text-micro uppercase text-ink-3">By ticket</h3>
            {s.perTicket.length === 0 ? (
              <p className="text-ui text-ink-3">No confirmed attendees yet.</p>
            ) : (
              <ul className="flex flex-col gap-5">
                {s.perTicket.map(t => (
                  <li key={t.id} className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-ui font-semibold text-ink">{t.name}</span>
                      <span className="tabular shrink-0 text-meta text-ink-2">
                        <span className="font-semibold text-ink">{fmtNumber(t.checkedIn)}</span> of {fmtNumber(t.confirmed)}
                        <span className="text-ink-3"> · {t.confirmed - t.checkedIn > 0 ? `${fmtNumber(t.confirmed - t.checkedIn)} to come` : 'all here'}</span>
                      </span>
                    </div>
                    <ArrivalMeter checkedIn={t.checkedIn} confirmed={t.confirmed} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-micro uppercase text-ink-3">Latest check-ins</h3>
            <RecentList recent={s.recent} />
          </section>
        </div>
      ) : null}
    </Sheet>
  );
}

function StatsSkeleton() {
  return (
    <div className="flex flex-col gap-8 p-5 sm:p-6" aria-busy aria-label="Loading arrivals">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-14 w-40" />
        <Skeleton className="h-2.5 w-full rounded-full" />
      </div>
      <Skeleton className="h-20 w-full rounded-lg" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}
