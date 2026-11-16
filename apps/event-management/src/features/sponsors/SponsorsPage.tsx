import { HandHeart, Plus } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { fmtMoneyCompact, pct, plural } from '@project/shared/format';
import { AnimatedNumber, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatStrip, pageEnter } from '@project/shared/ui';
import { navigate, useRoute } from '../../lib/router';
import { PackagesStrip } from './PackagesStrip';
import { useMoveSponsor, useSponsors, STATUSES } from './queries';
import { SponsorBoard } from './SponsorBoard';
import { SponsorSheet } from './SponsorSheet';

function BoardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3" aria-busy aria-label="Loading sponsors">
      {STATUSES.map((s, col) => (
        <div key={s} className="flex flex-col gap-2.5 rounded-xl border border-line bg-sunken/50 p-3">
          <div className="flex justify-between px-1.5 pb-2 pt-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-14" />
          </div>
          {Array.from({ length: 3 - col }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-5 w-24" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SponsorsPage() {
  const route = useRoute();
  const q = useSponsors();
  const move = useMoveSponsor();
  const sponsors = q.data?.sponsors ?? [];
  const openId = route.segments[1] ?? null;

  const stats = useMemo(() => {
    const signed = sponsors.filter(s => s.status !== 'Prospect');
    const committed = signed.reduce((n, s) => n + s.amount, 0);
    const received = sponsors.filter(s => s.status === 'Paid').reduce((n, s) => n + s.amount, 0);
    const prospects = sponsors.filter(s => s.status === 'Prospect');
    return {
      committed,
      signed: signed.length,
      received,
      prospects: prospects.length,
      pipeline: prospects.reduce((n, s) => n + s.amount, 0),
      inquiries: prospects.filter(s => s.source === 'Website inquiry').length,
      passesUsed: signed.reduce((n, s) => n + s.passesUsed, 0),
      passes: signed.reduce((n, s) => n + s.staffPasses, 0),
    };
  }, [sponsors]);

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <PageHeader
        title="Sponsors"
        description={q.data ? `${plural(sponsors.length, 'sponsor')} on the board. Drag a card to move it along.` : <Skeleton className="mt-1 h-4 w-56" />}
        actions={
          <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={() => navigate('/sponsors/new')} disabled={!q.data}>
            Add sponsor
          </Button>
        }
      />

      {q.isPending ? (
        <div className="flex flex-col gap-6">
          <StatStrip loading stats={[{ label: 'Committed', value: '' }, { label: 'Received', value: '' }, { label: 'Prospects', value: '' }, { label: 'Booth passes', value: '' }]} />
          <BoardSkeleton />
        </div>
      ) : q.isError || !q.data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="flex flex-col gap-6">
          <StatStrip
            stats={[
              { label: 'Committed', value: <AnimatedNumber value={stats.committed} format={fmtMoneyCompact} />, hint: `${plural(stats.signed, 'sponsor')} signed` },
              { label: 'Received', value: <AnimatedNumber value={stats.received} format={fmtMoneyCompact} />, hint: `${pct(stats.received, stats.committed)}% of committed`, tone: stats.received > 0 && stats.received >= stats.committed ? 'success' : 'default' },
              {
                label: 'Prospects',
                value: <AnimatedNumber value={stats.prospects} />,
                hint: `${fmtMoneyCompact(stats.pipeline)} in the pipeline${stats.inquiries ? ` · ${plural(stats.inquiries, 'inquiry', 'inquiries')}` : ''}`,
              },
              {
                label: 'Booth passes',
                value: (
                  <span>
                    <AnimatedNumber value={stats.passesUsed} />
                    <span className="text-ink-3"> / {stats.passes}</span>
                  </span>
                ),
                hint: stats.passes ? `${stats.passes - stats.passesUsed} still to register` : 'No passes included yet',
              },
            ]}
          />
          <PackagesStrip packages={q.data.packages} />
          {sponsors.length === 0 ? (
            <Card>
              <EmptyState
                icon={HandHeart}
                title="No sponsors yet"
                description="Track every company from first conversation to paid. Inquiries from the Event Site land here as prospects."
                action={
                  <Button variant="primary" icon={<Plus size={16} weight="bold" />} onClick={() => navigate('/sponsors/new')}>
                    Add sponsor
                  </Button>
                }
              />
            </Card>
          ) : (
            <SponsorBoard sponsors={sponsors} onMove={(id, status) => move.mutate({ id, status })} onOpen={id => navigate(`/sponsors/${id}`)} />
          )}
        </div>
      )}

      {q.data && (
        <SponsorSheet
          open={!!openId}
          id={openId}
          sponsor={sponsors.find(s => s.id === openId) ?? null}
          packages={q.data.packages}
          hasCompTicket={q.data.hasCompTicket}
          onClose={() => navigate('/sponsors')}
        />
      )}
    </motion.div>
  );
}
