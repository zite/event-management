import {
  ArrowRight,
  CalendarDots,
  CheckCircle,
  ClockCountdown,
  CurrencyDollar,
  HandHeart,
  Microphone,
  Queue,
  UserPlus,
  type Icon,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useAuth } from 'zitejs/auth';
import { EVENT, eventDateRange } from '@project/shared/event';
import { firstName, fmtMoney, fmtMoneyCompact, fmtNumber, fmtRelative, pct, plural } from '@project/shared/format';
import {
  AnimatedNumber,
  Avatar,
  Badge,
  Button,
  CapacityMeter,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Skeleton,
  StatStrip,
  StatusBadge,
  cn,
  listItem,
  listStagger,
  pageEnter,
} from '@project/shared/ui';
import { Link, navigate } from '../../lib/router';
import { RegistrationsChart } from './RegistrationsChart';
import { useOverview, type Overview } from './queries';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

type Attention = { icon: Icon; tone: 'danger' | 'warning' | 'info' | 'neutral'; text: string; detail?: string; to: string };

function attentionItems(o: Overview): Attention[] {
  const items: Attention[] = [];
  if (o.tasks.overdue.length)
    items.push({
      icon: ClockCountdown,
      tone: 'danger',
      text: `${plural(o.tasks.overdue.length, 'task')} overdue`,
      detail: o.tasks.overdue[0]?.task,
      to: '/planning/tasks?view=overdue',
    });
  if (o.speakers.incomplete.length)
    items.push({
      icon: Microphone,
      tone: 'warning',
      text: `${plural(o.speakers.incomplete.length, 'speaker')} still owe details`,
      detail: o.speakers.incomplete
        .slice(0, 2)
        .map(s => `${firstName(s.fullName)}: ${s.missing.join(', ').toLowerCase()}`)
        .join(' · '),
      to: '/speakers?view=incomplete',
    });
  if (o.totals.waitlisted)
    items.push({
      icon: Queue,
      tone: 'warning',
      text: `${plural(o.totals.waitlisted, 'person', 'people')} on the waitlist`,
      detail: 'Add capacity or move people to confirmed',
      to: '/attendees?status=Waitlisted',
    });
  if (o.totals.unpaidCount)
    items.push({
      icon: CurrencyDollar,
      tone: 'neutral',
      text: `${plural(o.totals.unpaidCount, 'attendee')} haven’t paid`,
      detail: `${fmtMoney(o.totals.unpaidAmount)} outstanding`,
      to: '/attendees?payment=Unpaid',
    });
  if (o.sponsors.prospects)
    items.push({
      icon: HandHeart,
      tone: 'info',
      text: `${plural(o.sponsors.prospects, 'sponsor prospect')} to follow up`,
      to: '/sponsors',
    });
  if (o.agenda.draft)
    items.push({
      icon: CalendarDots,
      tone: 'neutral',
      text: `${plural(o.agenda.draft, 'draft session')} not on the public agenda`,
      to: '/agenda?status=Draft',
    });
  return items;
}

const toneIcon = {
  danger: 'bg-danger/10 text-danger',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
  neutral: 'bg-sunken text-ink-2',
};

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Loading overview">
      <StatStrip loading stats={[{ label: 'Registered', value: '' }, { label: 'Revenue', value: '' }, { label: 'Capacity', value: '' }, { label: 'Speakers ready', value: '' }]} />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-6 h-[220px] w-full" />
        </Card>
        <Card className="flex flex-col gap-6 p-6 lg:col-span-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

export function OverviewPage() {
  const { user } = useAuth();
  const q = useOverview();
  const o = q.data;
  const name = firstName(user?.firstName || user?.name || '');

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <header className="flex flex-col gap-5 pb-8 pt-10 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="mb-2 text-micro uppercase text-ink-3">
            {greeting()}
            {name ? `, ${name}` : ''}
          </div>
          <h1 className="font-display text-display-lg font-semibold text-ink">{EVENT.name}</h1>
          <p className="mt-2 text-body text-ink-2">
            {eventDateRange()} · {EVENT.venue.name}, {EVENT.venue.city.split(',')[0]}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary" icon={<CalendarDots size={18} />} onClick={() => navigate('/agenda')}>
            Agenda
          </Button>
          <Button variant="primary" icon={<UserPlus size={18} weight="bold" />} onClick={() => navigate('/attendees?new=1')}>
            Add attendee
          </Button>
        </div>
      </header>

      {q.isPending ? (
        <OverviewSkeleton />
      ) : q.isError || !o ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="flex flex-col gap-6">
          <StatStrip
            stats={[
              {
                label: 'Registered',
                value: <AnimatedNumber value={o.totals.confirmed} />,
                hint:
                  o.totals.thisWeek > 0 ? (
                    <span>
                      <span className="font-semibold text-success">+{o.totals.thisWeek}</span> this week
                      {o.totals.lastWeek > 0 ? ` · ${o.totals.lastWeek} the week before` : ''}
                    </span>
                  ) : (
                    'No new registrations this week'
                  ),
              },
              {
                label: 'Revenue',
                value: <AnimatedNumber value={o.totals.revenue} format={fmtMoneyCompact} />,
                hint: `${fmtMoneyCompact(o.totals.collected)} collected · ${fmtMoneyCompact(o.totals.unpaidAmount)} outstanding`,
              },
              {
                label: 'Capacity',
                value: (
                  <span>
                    <AnimatedNumber value={pct(o.tickets.filter(t => t.visibility === 'Public').reduce((s, t) => s + t.sold, 0), o.totals.capacity)} />
                    <span className="text-ink-3">%</span>
                  </span>
                ),
                hint: `${fmtNumber(o.totals.capacity)} public seats · ${fmtNumber(o.totals.waitlisted)} waitlisted`,
              },
              {
                label: 'Speakers ready',
                value: (
                  <span>
                    <AnimatedNumber value={o.speakers.confirmed - o.speakers.incomplete.length} />
                    <span className="text-ink-3"> / {o.speakers.confirmed}</span>
                  </span>
                ),
                hint: o.speakers.invited ? `${plural(o.speakers.invited, 'invite')} awaiting a reply` : 'Every invite answered',
              },
            ]}
          />

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="flex flex-col lg:col-span-8">
              <CardHeader
                title="Registrations"
                description={`Since sales opened · ${fmtNumber(o.trend.at(-1)?.cumulative ?? 0)} active registrations`}
                action={
                  <Button variant="ghost" size="sm" iconRight={<ArrowRight size={14} weight="bold" />} onClick={() => navigate('/attendees')}>
                    All attendees
                  </Button>
                }
              />
              <div className="flex min-h-[260px] flex-1 flex-col px-3 pb-4 pt-4 sm:px-4">
                {o.trend.some(p => p.cumulative > 0) ? (
                  <RegistrationsChart data={o.trend} />
                ) : (
                  <EmptyState compact icon={UserPlus} title="No registrations yet" description="Share the Event Site and they’ll show up here as they come in." />
                )}
              </div>
            </Card>

            <Card className="flex flex-col lg:col-span-4">
              <CardHeader
                title="Tickets"
                description={`${plural(o.tickets.length, 'ticket type')}`}
                action={
                  <Button variant="ghost" size="sm" onClick={() => navigate('/tickets')}>
                    Manage
                  </Button>
                }
              />
              <motion.ul variants={listStagger} initial="hidden" animate="show" className="flex flex-1 flex-col gap-5 px-5 pb-6 pt-5 sm:px-6">
                {o.tickets.length === 0 && <li className="text-ui text-ink-3">No tickets yet.</li>}
                {o.tickets
                  .filter(t => t.quantity > 0)
                  .map(t => (
                    <motion.li key={t.id} variants={listItem} className="flex flex-col gap-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-ui font-semibold text-ink">
                          {t.name}
                          {t.visibility === 'Hidden' && <span className="ml-2 text-meta font-normal text-ink-3">Hidden</span>}
                        </span>
                        <span className="tabular shrink-0 text-meta text-ink-3">{fmtMoney(t.price, { free: true })}</span>
                      </div>
                      <CapacityMeter sold={t.sold} capacity={t.quantity} waitlisted={t.waitlisted} size="sm" />
                    </motion.li>
                  ))}
              </motion.ul>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader title="Needs attention" description="The few things worth your time today" />
              {(() => {
                const items = attentionItems(o);
                if (!items.length)
                  return <EmptyState compact icon={CheckCircle} title="Nothing needs you right now" description="Tasks, speakers, payments and the waitlist are all in order." />;
                return (
                  <motion.ul variants={listStagger} initial="hidden" animate="show" className="mt-3 divide-y divide-line border-t border-line">
                    {items.map(item => (
                      <motion.li key={item.text} variants={listItem}>
                        <Link to={item.to} className="group flex min-h-[64px] items-center gap-4 px-5 py-3 transition-colors hover:bg-hover/70 sm:px-6">
                          <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', toneIcon[item.tone])}>
                            <item.icon size={18} weight="bold" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-ui font-semibold text-ink">{item.text}</span>
                            {item.detail && <span className="block truncate text-meta text-ink-3">{item.detail}</span>}
                          </span>
                          <ArrowRight size={16} className="shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink" />
                        </Link>
                      </motion.li>
                    ))}
                  </motion.ul>
                );
              })()}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Latest registrations" description="Newest first" />
              {o.recent.length === 0 ? (
                <EmptyState compact icon={UserPlus} title="No one yet" description="New registrations land here the moment they happen." />
              ) : (
                <motion.ul variants={listStagger} initial="hidden" animate="show" className="mt-3 divide-y divide-line border-t border-line">
                  {o.recent.map(r => (
                    <motion.li key={r.id} variants={listItem}>
                      <Link to={`/attendees/${r.id}`} className="flex min-h-[60px] items-center gap-3 px-5 py-2.5 transition-colors hover:bg-hover/70 sm:px-6">
                        <Avatar name={r.fullName} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-ui font-semibold text-ink">{r.fullName}</span>
                          <span className="block truncate text-meta text-ink-3">
                            {r.ticketName ?? 'No ticket'} · {fmtRelative(r.registeredAt)}
                          </span>
                        </span>
                        {r.status === 'Confirmed' ? (
                          r.source && r.source !== 'Online' ? <Badge>{r.source}</Badge> : null
                        ) : (
                          <StatusBadge status={r.status} />
                        )}
                      </Link>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-title text-ink">Budget</h2>
                  <p className="mt-0.5 text-meta text-ink-3">
                    {fmtMoney(o.budget.actual)} spent or committed of {fmtMoney(o.budget.planned)} planned
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/planning/budget')}>
                  Open
                </Button>
              </div>
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line">
                <motion.div
                  className={cn('h-full rounded-full', o.budget.actual > o.budget.planned ? 'bg-danger' : 'bg-ink')}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, pct(o.budget.actual, o.budget.planned))}%` }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <div className="mt-2 flex justify-between text-meta">
                <span className="tabular text-ink-2">{pct(o.budget.actual, o.budget.planned)}% used</span>
                <span className={cn(o.budget.overCount ? 'font-semibold text-warning' : 'text-ink-3')}>
                  {o.budget.overCount ? `${plural(o.budget.overCount, 'line')} over plan` : 'Every line within plan'}
                </span>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-title text-ink">Sponsorship</h2>
                  <p className="mt-0.5 text-meta text-ink-3">
                    {fmtMoney(o.sponsors.committed)} committed · {fmtMoney(o.sponsors.paid)} received
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/sponsors')}>
                  Open
                </Button>
              </div>
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line">
                <motion.div
                  className="h-full rounded-full bg-success"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct(o.sponsors.paid, o.sponsors.committed)}%` }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <div className="mt-2 flex justify-between text-meta">
                <span className="tabular text-ink-2">{pct(o.sponsors.paid, o.sponsors.committed)}% received</span>
                <span className="text-ink-3">{plural(o.sponsors.count, 'sponsor')}</span>
              </div>
            </Card>
          </div>
        </div>
      )}
    </motion.div>
  );
}
