import { ArrowSquareOut, SignOut, Ticket } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useAuth } from 'zitejs/auth';
import { EVENT } from '@project/shared/event';
import { firstName } from '@project/shared/format';
import { Badge, Button, ErrorState, StatusBadge, Tabs, easeOutExpo, type TabOption } from '@project/shared/ui';
import { TicketStub } from '@project/shared/ui/TicketStub';
import { Serif } from '../../components/Accent';
import { Container } from '../../components/Section';
import { TicketActions, TicketNotes } from '../../components/TicketActions';
import { apiError } from '../../lib/errors';
import { useTitle } from '../../lib/useTitle';
import { usePortal, type Portal } from './queries';
import { PortalSkeleton } from './RequireAuth';
import { SpeakerTab } from './SpeakerTab';
import { SponsorTab } from './SponsorTab';

type TabId = 'ticket' | 'speaker' | 'sponsor';

export function PortalPage() {
  useTitle('My ticket');
  const { user, logout } = useAuth();
  const q = usePortal(user?.email ?? '');
  const search = useSearch({ from: '/_app/portal' });
  const navigate = useNavigate();
  const signOut = () => logout({ returnTo: window.location.origin });

  if (q.isPending)
    return (
      <Container className="pb-24 pt-12 sm:pt-16" aria-busy aria-label="Loading your portal">
        <PortalSkeleton />
      </Container>
    );
  if (q.isError)
    return (
      <Container className="py-24">
        <ErrorState title="Your details didn’t load" error={apiError(q.error).message} onRetry={() => q.refetch()} />
      </Container>
    );

  const p = q.data;
  if (!p.attendee && !p.speaker && p.sponsors.length === 0) return <UnknownPerson email={p.email} onSignOut={signOut} />;

  const tabs: TabOption<TabId>[] = [{ value: 'ticket', label: 'My ticket' }];
  if (p.speaker) tabs.push({ value: 'speaker', label: 'Speaker', count: p.speaker.missing.length || undefined });
  if (p.sponsors.length) tabs.push({ value: 'sponsor', label: p.sponsors.length === 1 ? 'Sponsor' : 'Sponsors' });
  // Someone without a live ticket came here for their speaker or sponsor work.
  const hasTicket = !!p.attendee && p.attendee.status !== 'Cancelled';
  const fallback: TabId = hasTicket ? 'ticket' : (tabs[1]?.value ?? 'ticket');
  const asked = (search.tab ?? null) as TabId | null;
  const tab: TabId = tabs.some(t => t.value === asked) ? (asked as TabId) : fallback;
  const name = firstName(p.name) || 'there';

  const intro = p.speaker
    ? 'Your ticket and your speaker profile, in one place. Keep your details current and we’ll handle the rest.'
    : p.sponsors.length
      ? 'Your ticket, your company’s listing and your team’s passes.'
      : `Everything you need for ${EVENT.name}.`;

  return (
    <Container className="pb-24 pt-10 sm:pt-16">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: easeOutExpo }}>
        <div className="flex items-start justify-between gap-4">
          <div className="mb-5 flex min-w-0 items-center gap-2.5 text-meta text-ink-3">
            <span className="h-px w-6 shrink-0 bg-line-strong" aria-hidden />
            <span className="truncate">
              Signed in as <span className="font-semibold text-ink-2">{p.email}</span>
            </span>
          </div>
          <Button variant="ghost" size="sm" icon={<SignOut size={16} />} onClick={signOut} className="-mt-2 shrink-0">
            Sign out
          </Button>
        </div>
        <h1 className="font-display text-[48px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[72px]">
          Hi, <Serif>{name}</Serif>
        </h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-[27px] text-ink-2">{intro}</p>
      </motion.div>

      {tabs.length > 1 && (
        <Tabs
          className="mt-10 overflow-x-auto"
          value={tab}
          onChange={v => navigate({ to: '/portal', search: v === fallback ? {} : { tab: v }, replace: true })}
          options={tabs}
        />
      )}

      <div className={tabs.length > 1 ? 'mt-8' : 'mt-10'}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.35, ease: easeOutExpo }}
          >
            {tab === 'ticket' && <MyTicketTab attendee={p.attendee} />}
            {tab === 'speaker' && p.speaker && <SpeakerTab speaker={p.speaker} />}
            {tab === 'sponsor' && <SponsorTab sponsors={p.sponsors} me={p.email} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Container>
  );
}

function MyTicketTab({ attendee }: { attendee: Portal['attendee'] }) {
  if (!attendee || attendee.status === 'Cancelled') {
    return (
      <div className="flex max-w-[880px] flex-col items-start gap-5 rounded-3xl border border-dashed border-line-strong p-8 sm:p-12">
        <span className="grid size-14 place-items-center rounded-full bg-sunken text-ink-2 ring-1 ring-line">
          <Ticket size={28} weight="duotone" />
        </span>
        <div>
          <h2 className="font-display text-display-sm font-semibold text-ink">{attendee ? 'Your registration was cancelled' : 'No ticket yet'}</h2>
          <p className="mt-2 max-w-lg text-body text-ink-2">
            {attendee
              ? `Your ${attendee.ticketName} seat went to someone on the waitlist. Tickets are still available if your plans change.`
              : 'Speakers and sponsor staff get a pass from the team, and it will show up here once it’s issued. You can also register yourself.'}
          </p>
        </div>
        <Button asChild variant="primary" size="lg">
          <Link to="/register">{attendee ? 'Register again' : 'Register'}</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="flex max-w-[880px] flex-col gap-6">
      <div className="print-ticket">
        <TicketStub
          interactive
          notchClassName="bg-paper"
          attendeeName={attendee.fullName}
          company={attendee.company}
          ticketName={attendee.ticketName}
          code={attendee.code}
          status={attendee.status}
          checkedIn={attendee.checkedIn}
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={attendee.status} />
          {attendee.paymentStatus && attendee.paymentStatus !== 'Free' && <StatusBadge status={attendee.paymentStatus} />}
          {attendee.checkedIn && <Badge tone="success">Checked in</Badge>}
        </div>
        <TicketActions
          ticket={attendee}
          extra={
            <Button asChild variant="ghost">
              <Link to="/ticket/$code" params={{ code: attendee.code }}>
                <ArrowSquareOut size={18} />
                Ticket page
              </Link>
            </Button>
          }
        />
      </div>
      <TicketNotes ticket={attendee} />
    </div>
  );
}

function UnknownPerson({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  return (
    <Container className="flex min-h-[66vh] flex-col justify-center py-20">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: easeOutExpo }} className="max-w-3xl">
        <span className="grid size-14 place-items-center rounded-full bg-sunken text-ink-2 ring-1 ring-line">
          <Ticket size={28} weight="duotone" />
        </span>
        <h1 className="mt-8 text-balance font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[60px]">
          We couldn’t find a ticket for <Serif className="break-all">{email}</Serif>
        </h1>
        <p className="mt-5 max-w-xl text-pretty text-[17px] leading-[27px] text-ink-2">
          If you registered with another email, sign out and sign in with that one. If you haven’t registered yet, there’s still time.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="primary" size="lg">
            <Link to="/register">Register</Link>
          </Button>
          <Button variant="secondary" size="lg" icon={<SignOut size={18} />} onClick={onSignOut}>
            Sign out
          </Button>
        </div>
        <p className="mt-10 text-ui text-ink-2">
          Speaker or sponsor and expected to see your details here? Write to{' '}
          <a href={`mailto:${EVENT.organizer.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">
            {EVENT.organizer.email}
          </a>
          .
        </p>
      </motion.div>
    </Container>
  );
}
