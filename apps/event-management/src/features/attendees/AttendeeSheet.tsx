import {
  ArrowCounterClockwise,
  ArrowUUpLeft,
  Check,
  CheckCircle,
  Copy,
  CurrencyDollar,
  DotsThree,
  EnvelopeSimple,
  Info,
  PencilSimple,
  Queue,
  UserMinus,
  UserSwitch,
  XCircle,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { EMAIL_RE, firstName, fmtDate, fmtDateTime, fmtMoney, fmtTime } from '@project/shared/format';
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Menu,
  Sheet,
  Skeleton,
  Spinner,
  StatusBadge,
  Textarea,
  Tooltip,
  cn,
  easeOutExpo,
  type MenuItem,
} from '@project/shared/ui';
import { TicketStub } from '@project/shared/ui/TicketStub';
import { apiError, errorText } from './apiError';
import {
  useAttendee,
  useResendAttendeeEmail,
  useSetAttendeePayment,
  useSetAttendeeStatus,
  useUpdateAttendee,
  type AttendeeRow,
  type TicketOption,
} from './queries';

/* ---------- Details ---------- */

function Row({ label, children, empty }: { label: string; children?: ReactNode; empty?: boolean }) {
  return (
    <div className="grid grid-cols-[128px_minmax(0,1fr)] items-baseline gap-4 py-2.5">
      <dt className="text-meta text-ink-3">{label}</dt>
      <dd className={cn('min-w-0 break-words text-ui', empty ? 'text-ink-3' : 'text-ink')}>{empty ? '–' : children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-micro uppercase text-ink-3">{title}</h3>
      <dl className="mt-1.5 divide-y divide-line border-t border-line">{children}</dl>
    </section>
  );
}

function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <a href={`mailto:${email}`} className="truncate text-accent underline-offset-4 hover:underline">
        {email}
      </a>
      <Tooltip content={copied ? 'Copied' : 'Copy email'}>
        <Button
          variant="ghost"
          size="icon-sm"
          className="size-7 shrink-0"
          aria-label="Copy email"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(email);
              setCopied(true);
              toast.success('Email copied');
            } catch {
              toast.error('Your browser blocked copying. Select the address instead.');
            }
          }}
        >
          {copied ? <Check size={16} weight="bold" className="text-success" /> : <Copy size={16} />}
        </Button>
      </Tooltip>
    </span>
  );
}

function Details({ a }: { a: AttendeeRow }) {
  const owes = a.paymentStatus !== 'Free' && a.amountDue > 0;
  return (
    <div className="flex flex-col gap-6">
      <Section title="Contact">
        <Row label="Email">
          <CopyEmail email={a.email} />
        </Row>
        <Row label="Phone" empty={!a.phone}>
          <a href={`tel:${a.phone}`} className="tabular hover:underline">
            {a.phone}
          </a>
        </Row>
        <Row label="Company" empty={!a.company}>
          {a.company}
        </Row>
        <Row label="Job title" empty={!a.jobTitle}>
          {a.jobTitle}
        </Row>
        <Row label="Dietary needs" empty={!a.dietaryNeeds}>
          {a.dietaryNeeds}
        </Row>
      </Section>

      <Section title="Registration">
        <Row label="Ticket" empty={!a.ticketName}>
          {a.ticketName}
        </Row>
        <Row label="Source" empty={!a.source}>
          {a.source}
        </Row>
        {a.promoCode && (
          <Row label="Promo code">
            <span className="font-mono text-meta font-semibold tracking-wide">{a.promoCode}</span>
          </Row>
        )}
        {a.sponsorName && <Row label="Sponsor">{a.sponsorName}</Row>}
        <Row label="Registered" empty={!a.registeredAt}>
          <span className="tabular">
            {fmtDate(a.registeredAt)}, {fmtTime(a.registeredAt)}
          </span>
        </Row>
        <Row label="Checked in" empty={!a.checkedInAt}>
          <span className="tabular">{fmtDateTime(a.checkedInAt)}</span>
          {a.checkedInBy && <span className="text-ink-2"> by {a.checkedInBy}</span>}
        </Row>
      </Section>

      <Section title="Payment">
        <Row label="Status">
          <span className="flex items-center gap-2">
            <StatusBadge status={a.paymentStatus ?? 'Free'} />
            {owes && <span className="tabular text-ink-2">{fmtMoney(a.amountDue)}</span>}
          </span>
        </Row>
        {a.paymentReference && (
          <Row label="Reference">
            <span className="tabular">{a.paymentReference}</span>
          </Row>
        )}
      </Section>

      <Section title="Notes">
        <div className="py-2.5">
          {a.notes ? <p className="whitespace-pre-wrap text-ui text-ink">{a.notes}</p> : <p className="text-ui text-ink-3">No notes yet.</p>}
        </div>
      </Section>
    </div>
  );
}

/* ---------- Edit form ---------- */

type Draft = { fullName: string; email: string; company: string; jobTitle: string; phone: string; dietaryNeeds: string; notes: string };

function EditDetails({ a, onDone }: { a: AttendeeRow; onDone: () => void }) {
  const update = useUpdateAttendee();
  const [draft, setDraft] = useState<Draft>({
    fullName: a.fullName,
    email: a.email,
    company: a.company,
    jobTitle: a.jobTitle,
    phone: a.phone,
    dietaryNeeds: a.dietaryNeeds,
    notes: a.notes,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const set = (key: keyof Draft) => (v: string) => {
    setDraft(d => ({ ...d, [key]: v }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };
  const busy = update.isPending;

  const save = () => {
    const next: typeof errors = {};
    if (draft.fullName.trim().length < 2) next.fullName = 'Add their full name.';
    if (!EMAIL_RE.test(draft.email.trim())) next.email = 'Add a valid email address.';
    setErrors(next);
    if (Object.keys(next).length) return;
    update.mutate(
      { id: a.id, ...draft },
      {
        onSuccess: row => {
          toast.success(`${firstName(row.fullName)}’s details saved`);
          onDone();
        },
        onError: err => {
          const e = apiError(err);
          if (e.code === 'CONFLICT') setErrors(x => ({ ...x, email: e.message }));
          else toast.error(e.message);
        },
      },
    );
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: easeOutExpo }}
      onSubmit={e => {
        e.preventDefault();
        save();
      }}
      className="flex flex-col gap-4"
      aria-label="Edit details"
    >
      <fieldset disabled={busy} className="contents">
        <Field label="Full name" error={errors.fullName}>
          {id => <Input id={id} value={draft.fullName} onChange={e => set('fullName')(e.target.value)} invalid={!!errors.fullName} autoFocus />}
        </Field>
        <Field label="Email" error={errors.email}>
          {id => <Input id={id} type="email" value={draft.email} onChange={e => set('email')(e.target.value)} invalid={!!errors.email} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company" optional>
            {id => <Input id={id} value={draft.company} onChange={e => set('company')(e.target.value)} />}
          </Field>
          <Field label="Job title" optional>
            {id => <Input id={id} value={draft.jobTitle} onChange={e => set('jobTitle')(e.target.value)} />}
          </Field>
          <Field label="Phone" optional>
            {id => <Input id={id} type="tel" value={draft.phone} onChange={e => set('phone')(e.target.value)} />}
          </Field>
          <Field label="Dietary needs" optional>
            {id => <Input id={id} value={draft.dietaryNeeds} onChange={e => set('dietaryNeeds')(e.target.value)} placeholder="Vegetarian, nut allergy…" />}
          </Field>
        </div>
        <Field label="Notes" optional hint="Only the team sees these.">
          {id => <Textarea id={id} rows={3} value={draft.notes} onChange={e => set('notes')(e.target.value)} />}
        </Field>
      </fieldset>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={busy}>
          Save changes
        </Button>
      </div>
    </motion.form>
  );
}

/* ---------- Actions ---------- */

type Pending = 'checkIn' | 'undoCheckIn' | 'confirm' | 'cancel' | 'resend' | 'paid' | 'unpaid' | 'refunded' | null;

function Actions({ a, ticket, onEdit, editing }: { a: AttendeeRow; ticket?: TicketOption; onEdit: () => void; editing: boolean }) {
  const status = useSetAttendeeStatus();
  const payment = useSetAttendeePayment();
  const resend = useResendAttendeeEmail();
  const [pending, setPending] = useState<Pending>(null);
  const [ask, setAsk] = useState<'cancel' | 'confirm' | 'paid' | null>(null);
  const [reference, setReference] = useState('');
  const referenceInput = useRef<HTMLInputElement>(null);
  const name = firstName(a.fullName) || 'They';

  // A dialog opened over the sheet hands focus to its close button once its
  // focus trap settles, which can land after our own focus call. For a short
  // window, send any focus inside the dialog to the one field instead.
  useEffect(() => {
    if (ask !== 'paid') return;
    const until = Date.now() + 600;
    const redirect = (e: FocusEvent) => {
      const input = referenceInput.current;
      if (!input || e.target === input || Date.now() > until) return;
      if (input.closest('[role="dialog"]')?.contains(e.target as Node)) input.focus();
    };
    document.addEventListener('focusin', redirect);
    const t = setTimeout(() => referenceInput.current?.focus(), 30);
    return () => {
      document.removeEventListener('focusin', redirect);
      clearTimeout(t);
    };
  }, [ask]);

  const run = (action: 'checkIn' | 'undoCheckIn' | 'confirm' | 'cancel') => {
    setPending(action);
    status.mutate(
      { id: a.id, action },
      {
        onSuccess: res => {
          setAsk(null);
          if (action === 'checkIn')
            toast.success(`${name} checked in`, {
              action: { label: 'Undo', onClick: () => status.mutate({ id: a.id, action: 'undoCheckIn' }) },
            });
          if (action === 'undoCheckIn') toast.success(`${name}’s check-in undone`);
          if (action === 'confirm') toast.success(`${name} moved to confirmed`, { description: 'We emailed them that a seat opened up.' });
          if (action === 'cancel')
            toast.success(`${name}’s registration cancelled`, {
              description: res.promoted ? `${res.promoted.fullName} moved off the waitlist and got an email.` : undefined,
            });
        },
        onError: err => toast.error(errorText(err)),
        onSettled: () => setPending(null),
      },
    );
  };

  const pay = (paymentStatus: 'Paid' | 'Unpaid' | 'Refunded', ref?: string) => {
    setPending(paymentStatus === 'Paid' ? 'paid' : paymentStatus === 'Unpaid' ? 'unpaid' : 'refunded');
    payment.mutate(
      { id: a.id, paymentStatus, reference: ref },
      {
        onSuccess: () => {
          setAsk(null);
          setReference('');
          toast.success(paymentStatus === 'Paid' ? `${name} marked paid` : paymentStatus === 'Unpaid' ? `${name} marked unpaid` : `${name} marked refunded`);
        },
        onError: err => toast.error(errorText(err)),
        onSettled: () => setPending(null),
      },
    );
  };

  const sendAgain = () => {
    setPending('resend');
    resend.mutate(a.id, {
      onSuccess: r => {
        if (r.sent) toast.success(`Email sent to ${a.email}`);
        else if (/demo/i.test(r.reason ?? '')) toast.success('Recorded, not delivered (demo address)');
        else toast.error(r.reason ?? 'The email didn’t go out. Try again in a moment.');
      },
      onError: err => toast.error(errorText(err)),
      onSettled: () => setPending(null),
    });
  };

  const busy = pending !== null;
  const owes = a.paymentStatus !== 'Free' && a.amountDue > 0;
  const letter = a.status === 'Waitlisted' ? 'the waitlist email' : a.status === 'Cancelled' ? 'the cancellation email' : 'their confirmation';
  const full = !!ticket && ticket.quantity > 0 && ticket.remaining <= 0;

  const menu: MenuItem[] = [{ label: 'Edit details', icon: <PencilSimple size={16} />, onSelect: onEdit, disabled: editing }];
  if (a.status === 'Confirmed' && a.paymentStatus === 'Paid')
    menu.push({ label: 'Mark refunded', icon: <ArrowUUpLeft size={16} />, onSelect: () => pay('Refunded') });
  if (a.status !== 'Cancelled')
    menu.push({ type: 'separator' }, { label: 'Cancel registration', icon: <UserMinus size={16} />, tone: 'danger', onSelect: () => setAsk('cancel') });

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {a.status === 'Confirmed' &&
          (a.checkedInAt ? (
            <Button
              variant="secondary"
              icon={<ArrowCounterClockwise size={16} />}
              loading={pending === 'undoCheckIn'}
              disabled={busy}
              onClick={() => run('undoCheckIn')}
              className="max-sm:w-full"
            >
              Undo check-in
            </Button>
          ) : (
            <Button variant="primary" icon={<CheckCircle size={18} />} loading={pending === 'checkIn'} disabled={busy} onClick={() => run('checkIn')} className="max-sm:w-full">
              Check in
            </Button>
          ))}
        {a.status === 'Waitlisted' && (
          <Button variant="primary" icon={<UserSwitch size={18} />} disabled={busy} loading={pending === 'confirm'} onClick={() => setAsk('confirm')} className="max-sm:w-full">
            Move to confirmed
          </Button>
        )}
        <Tooltip content={`Sends ${letter} again`}>
          <Button variant="secondary" icon={<EnvelopeSimple size={16} />} loading={pending === 'resend'} disabled={busy} onClick={sendAgain}>
            Resend email
          </Button>
        </Tooltip>
        {a.status === 'Confirmed' && owes && (
          <>
            {a.paymentStatus === 'Paid' ? (
              <Button variant="secondary" icon={<XCircle size={16} />} loading={pending === 'unpaid'} disabled={busy} onClick={() => pay('Unpaid')}>
                Mark unpaid
              </Button>
            ) : (
              <Button variant="secondary" icon={<CurrencyDollar size={16} />} loading={pending === 'paid'} disabled={busy} onClick={() => setAsk('paid')}>
                Mark paid
              </Button>
            )}
          </>
        )}
        <Menu
          trigger={
            <Button variant="secondary" size="icon" aria-label="More actions" disabled={busy && pending !== 'refunded'} className={cn(pending === 'refunded' && 'pointer-events-none')}>
              {pending === 'refunded' ? <Spinner /> : <DotsThree size={18} weight="bold" />}
            </Button>
          }
          items={menu}
        />
      </div>

      <ConfirmDialog
        open={ask === 'cancel'}
        onOpenChange={o => !o && setAsk(null)}
        title={`Cancel ${name}’s registration?`}
        description={
          a.status === 'Confirmed'
            ? `${name} gets an email that their registration is cancelled. Their ${a.ticketName ?? ''} seat goes to the next person on that ticket’s waitlist, who gets an email too.`
            : `${name} comes off the waitlist and gets an email that their registration is cancelled.`
        }
        confirmLabel="Cancel registration"
        pending={pending === 'cancel'}
        onConfirm={() => run('cancel')}
      />

      <ConfirmDialog
        open={ask === 'confirm'}
        onOpenChange={o => !o && setAsk(null)}
        tone="primary"
        title={`Move ${name} to confirmed?`}
        description={
          <>
            This skips the waitlist order: {name} gets a {a.ticketName ?? 'ticket'} seat now, even if others have waited longer.
            {full ? ` ${a.ticketName} is full, so this puts it one over capacity.` : ''} We’ll email {name} that a seat opened up.
          </>
        }
        confirmLabel="Move to confirmed"
        pending={pending === 'confirm'}
        onConfirm={() => run('confirm')}
      />

      <Dialog
        open={ask === 'paid'}
        onOpenChange={o => {
          if (pending === 'paid') return;
          if (!o) setAsk(null);
        }}
        size="sm"
        title="Mark as paid"
        description={`Record that ${name} paid ${fmtMoney(a.amountDue)} for ${a.ticketName ?? 'their ticket'}.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAsk(null)} disabled={pending === 'paid'}>
              Cancel
            </Button>
            <Button variant="primary" loading={pending === 'paid'} onClick={() => pay('Paid', reference)}>
              Mark paid
            </Button>
          </>
        }
      >
        <form
          onSubmit={e => {
            e.preventDefault();
            pay('Paid', reference);
          }}
        >
          <Field label="Payment reference" optional hint="An invoice, receipt or transfer number, so you can find it later.">
            {id => (
              <Input ref={referenceInput} id={id} value={reference} onChange={e => setReference(e.target.value)} placeholder="INV-2041" disabled={pending === 'paid'} />
            )}
          </Field>
        </form>
      </Dialog>
    </>
  );
}

/* ---------- Sheet ---------- */

function StatusNote({ a, ticket }: { a: AttendeeRow; ticket?: TicketOption }) {
  if (a.status === 'Confirmed') return null;
  const waitlisted = a.status === 'Waitlisted';
  return (
    <div className={cn('flex items-start gap-3 rounded-lg px-4 py-3 text-ui', waitlisted ? 'bg-warning/10 text-ink' : 'bg-sunken text-ink-2')}>
      {waitlisted ? <Queue size={18} className="mt-px shrink-0 text-warning" /> : <Info size={18} className="mt-px shrink-0 text-ink-3" />}
      <p>
        {waitlisted
          ? `On the ${a.ticketName ?? ''} waitlist since ${fmtDate(a.registeredAt)}. ${
              ticket && ticket.quantity > 0 && ticket.remaining <= 0 ? 'The ticket is full. ' : ''
            }Seats that open go to the waitlist in order, and each person gets an email when one is theirs.`
          : 'This registration is cancelled and its seat went back on sale. To bring them back, add them again.'}
      </p>
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6" aria-busy aria-label="Loading attendee">
      <Skeleton className="h-[236px] w-full rounded-2xl" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-9 w-9" />
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="grid grid-cols-[128px_1fr] gap-4">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-[60%]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AttendeeSheet({ id, tickets, onClose }: { id: string | undefined; tickets: TicketOption[]; onClose: () => void }) {
  // Keep showing the last attendee while the sheet animates closed.
  const [shownId, setShownId] = useState(id);
  useEffect(() => {
    if (id) setShownId(id);
  }, [id]);
  const [editing, setEditing] = useState(false);
  useEffect(() => setEditing(false), [shownId]);

  const q = useAttendee(shownId);
  const a = q.data;
  const ticket = tickets.find(t => t.id === a?.ticketId);
  const missing = q.isError && apiError(q.error).code === 'NOT_FOUND';

  return (
    <Sheet
      open={!!id}
      onOpenChange={o => !o && onClose()}
      title={a?.fullName ?? (missing ? 'Attendee not found' : 'Attendee')}
      eyebrow={a ? [a.ticketName, a.code].filter(Boolean).join(' · ') : 'Attendee'}
    >
      {a ? (
        <div className="flex flex-col gap-6 p-6">
          <TicketStub
            attendeeName={a.fullName}
            ticketName={a.ticketName ?? 'No ticket'}
            code={a.code}
            status={a.status}
            company={a.company || null}
            checkedIn={!!a.checkedInAt}
            notchClassName="bg-card"
          />
          <Actions a={a} ticket={ticket} editing={editing} onEdit={() => setEditing(true)} />
          <StatusNote a={a} ticket={ticket} />
          <AnimatePresence mode="wait" initial={false}>
            {editing ? (
              <EditDetails key="edit" a={a} onDone={() => setEditing(false)} />
            ) : (
              <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <Details a={a} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : missing ? (
        <EmptyState
          className="px-5"
          icon={UserMinus}
          title="This attendee isn’t here anymore"
          description="They may have been deleted. The list has everyone who is."
          action={<Button onClick={onClose}>Back to attendees</Button>}
        />
      ) : q.isError ? (
        <ErrorState error={errorText(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <SheetSkeleton />
      )}
    </Sheet>
  );
}
