import { MagnifyingGlass, SignIn, SignOut } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useAuth } from 'zitejs/auth';
import { EVENT, eventDateRange, eventPhase } from '@project/shared/event';
import { firstName } from '@project/shared/format';
import { Badge, Button, ConfirmDialog, ErrorState, Input, Skeleton, StatusBadge, cn, easeOutExpo } from '@project/shared/ui';
import { TicketStub } from '@project/shared/ui/TicketStub';
import { Serif } from '../../components/Accent';
import { NotFound } from '../../components/NotFound';
import { Container, Eyebrow } from '../../components/Section';
import { TicketActions, TicketNotes } from '../../components/TicketActions';
import { apiError } from '../../lib/errors';
import { useTitle } from '../../lib/useTitle';
import { FeedbackSection } from './FeedbackSection';
import { useCancelTicket, useTicket, type TicketView } from './queries';

export function TicketPage() {
  const { code } = useParams({ from: '/_app/ticket/$code' });
  const search = useSearch({ from: '/_app/ticket/$code' });
  const isNew = search.new === '1';
  const q = useTicket(code);
  useTitle(q.data ? 'Your ticket' : q.isError ? 'Ticket not found' : 'Your ticket');

  if (q.isPending) return <TicketSkeleton />;
  if (q.isError) {
    if (apiError(q.error).code === 'NOT_FOUND') return <TicketNotFound code={code} />;
    return (
      <Container className="py-24">
        <ErrorState title="Your ticket didn’t load" error={apiError(q.error).message} onRetry={() => q.refetch()} />
      </Container>
    );
  }
  return <TicketBody ticket={q.data} isNew={isNew} />;
}

function Headline({ ticket, isNew }: { ticket: TicketView; isNew: boolean }) {
  const city = EVENT.venue.city.split(',')[0];
  const name = firstName(ticket.fullName);
  if (ticket.status === 'Cancelled')
    return (
      <>
        This registration <Serif>is cancelled</Serif>
      </>
    );
  if (ticket.status === 'Waitlisted')
    return (
      <>
        You’re on the <Serif>waitlist.</Serif>
      </>
    );
  if (isNew)
    return (
      <>
        You’re <Serif>in.</Serif>
      </>
    );
  return (
    <>
      See you in {city}, <Serif>{name}.</Serif>
    </>
  );
}

function TicketBody({ ticket, isNew }: { ticket: TicketView; isNew: boolean }) {
  const reduce = useReducedMotion();
  const { hash } = useLocation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [wrongAccount, setWrongAccount] = useState(false);
  const { user, isLoading: authLoading, loginWithRedirect, logout } = useAuth();
  const signIn = () => loginWithRedirect({ redirectUrl: window.location.href });
  const cancel = useCancelTicket(ticket.code);
  const celebrate = isNew && !reduce && ticket.status !== 'Cancelled';
  const showFeedback = ticket.status === 'Confirmed' && (eventPhase() !== 'upcoming' || hash === '#feedback');

  useEffect(() => {
    if (hash === '#feedback') setTimeout(() => document.getElementById('feedback')?.scrollIntoView({ behavior: 'smooth' }), 500);
  }, [hash]);

  const sub =
    ticket.status === 'Cancelled'
      ? 'Your seat has gone to the next person on the waitlist. Changed your mind? Register again while tickets are available.'
      : isNew
        ? ticket.status === 'Waitlisted'
          ? `${ticket.ticketName} is sold out right now. We’ve saved your place and sent the details to ${ticket.emailMasked}.`
          : `Your ${ticket.ticketName} ticket is confirmed. We’ve sent it to ${ticket.emailMasked}. Show the QR code at the door.`
        : `${ticket.ticketName} · ${eventDateRange()} · ${EVENT.venue.name}. Doors open at ${EVENT.doorsOpen}.`;

  return (
    <Container className="pb-24 pt-10 sm:pt-16">
      <div className="mx-auto max-w-[880px]">
        <motion.div
          className="print-hide"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: easeOutExpo }}
        >
          <Eyebrow className="mb-5">{isNew ? (ticket.status === 'Waitlisted' ? 'Waitlist' : 'Registration complete') : 'Your ticket'}</Eyebrow>
          <h1 className="text-balance font-display text-[52px] font-semibold leading-[0.95] tracking-[-0.045em] text-ink sm:text-[88px]">
            <Headline ticket={ticket} isNew={isNew} />
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-[17px] leading-[27px] text-ink-2">{sub}</p>
        </motion.div>

        <div className="relative mt-10 sm:mt-14">
          {celebrate && (
            <motion.span
              aria-hidden
              className="print-hide pointer-events-none absolute inset-x-[10%] top-[10%] h-[80%] rounded-full bg-accent/[0.10] blur-3xl"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.6, ease: easeOutExpo, delay: 0.4 }}
            />
          )}
          <motion.div
            className={cn('print-ticket relative', celebrate && 'ticket-new')}
            style={{ transformPerspective: 1400 }}
            initial={celebrate ? { opacity: 0, y: 140, rotateX: 28, scale: 0.94 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={celebrate ? { type: 'spring', stiffness: 90, damping: 16, mass: 1, delay: 0.2 } : { duration: 0.7, ease: easeOutExpo, delay: 0.1 }}
          >
            <TicketStub
              interactive
              notchClassName="bg-paper"
              attendeeName={ticket.fullName}
              company={ticket.company}
              ticketName={ticket.ticketName}
              code={ticket.code}
              status={ticket.status}
              checkedIn={ticket.checkedIn}
            />
          </motion.div>
        </div>

        <motion.div
          className="print-hide mt-8 flex flex-col gap-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: easeOutExpo, delay: celebrate ? 1.1 : 0.25 }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} />
              {ticket.status === 'Confirmed' && ticket.paymentStatus && ticket.paymentStatus !== 'Free' && <StatusBadge status={ticket.paymentStatus} />}
              {ticket.checkedIn && <Badge tone="success">Checked in</Badge>}
            </div>
            <TicketActions ticket={ticket} />
          </div>

          <TicketNotes ticket={ticket} emailMasked={ticket.emailMasked} />

          {ticket.status === 'Cancelled' && (
            <div>
              <Button asChild variant="primary" size="lg">
                <Link to="/register">Register again</Link>
              </Button>
            </div>
          )}
        </motion.div>

        {showFeedback && <FeedbackSection ticket={ticket} />}

        {ticket.status !== 'Cancelled' && !ticket.checkedIn && (
          <div className="print-hide mt-16 flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ui text-ink-2">
              Can’t make it? Cancelling gives your seat to the next person on the waitlist.
              {!user && !authLoading && ` Sign in with the email we sent this ticket to (${ticket.emailMasked}) to cancel.`}
            </p>
            {user ? (
              <Button variant="danger-ghost" size="sm" className="self-start sm:self-auto" onClick={() => setConfirmOpen(true)}>
                Cancel my registration
              </Button>
            ) : (
              <Button variant="secondary" size="sm" className="self-start sm:self-auto" icon={<SignIn size={16} />} disabled={authLoading} onClick={signIn}>
                Sign in to cancel
              </Button>
            )}
          </div>
        )}

        {wrongAccount && user && ticket.status !== 'Cancelled' && (
          <div role="alert" className="print-hide mt-4 flex flex-col gap-3 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ui text-ink-2">
              You’re signed in as <span className="font-semibold text-ink">{user.email}</span>, but this ticket was sent to {ticket.emailMasked}. Sign in with
              that email to cancel it.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0 self-start sm:self-auto"
              icon={<SignOut size={16} />}
              onClick={() => logout({ returnTo: window.location.href })}
            >
              Switch account
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Cancel your registration?"
        description={`Your ${ticket.ticketName} ${ticket.status === 'Waitlisted' ? 'place on the waitlist' : 'seat'} goes to someone else, and this can’t be undone. You can register again while tickets are on sale.`}
        confirmLabel="Cancel registration"
        pending={cancel.isPending}
        onConfirm={() =>
          cancel.mutate(undefined, {
            onSuccess: () => {
              setConfirmOpen(false);
              toast.success('Registration cancelled');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            onError: err => {
              const { code, message } = apiError(err);
              if (code === 'FORBIDDEN') {
                setConfirmOpen(false);
                setWrongAccount(true);
              } else if (code === 'UNAUTHORIZED') signIn();
              else toast.error(message);
            },
          })
        }
      />
    </Container>
  );
}

function TicketNotFound({ code }: { code: string }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const lookup = (e: FormEvent) => {
    e.preventDefault();
    const next = value.trim();
    if (next) navigate({ to: '/ticket/$code', params: { code: next.toUpperCase() } });
  };
  return (
    <NotFound
      code={<span className="block break-all font-mono text-[44px] tracking-[-0.02em] sm:text-[96px]">{code.toUpperCase().slice(0, 12) || '—'}</span>}
      title="We couldn’t find that ticket"
      description="Check the confirmation code in your email: it looks like FW-7K3Q9M. Codes don’t use the letters O, I or L, so a zero or a one is usually right."
      action={
        <>
          <Button asChild variant="secondary" size="lg">
            <Link to="/portal">Sign in to find it</Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link to="/register">Register</Link>
          </Button>
        </>
      }
    >
      <form onSubmit={lookup} className="mt-8 flex max-w-md gap-2">
        <label htmlFor="lookup-code" className="sr-only">
          Confirmation code
        </label>
        <Input
          id="lookup-code"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="FW-7K3Q9M"
          autoComplete="off"
          spellCheck={false}
          className="font-mono uppercase tracking-wider placeholder:tracking-wider"
        />
        <Button type="submit" variant="primary" className="h-10" icon={<MagnifyingGlass size={16} weight="bold" />}>
          Find
        </Button>
      </form>
    </NotFound>
  );
}

function TicketSkeleton() {
  return (
    <Container className="pb-24 pt-10 sm:pt-16" aria-busy aria-label="Loading your ticket">
      <div className="mx-auto max-w-[880px]">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-6 h-20 w-3/4" />
        <Skeleton className="mt-5 h-5 w-2/3" />
        <Skeleton className="mt-14 h-[300px] w-full rounded-2xl" />
      </div>
    </Container>
  );
}
