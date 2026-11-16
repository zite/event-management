import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { EMAIL_RE, firstName, fmtMoney, fmtNumber } from '@project/shared/format';
import { Button, Checkbox, Dialog, Field, Input, Segmented, Select, Switch } from '@project/shared/ui';
import { apiError } from './apiError';
import { useCreateAttendee, type AttendeeRow, type TicketOption } from './queries';

type Draft = {
  fullName: string;
  email: string;
  company: string;
  jobTitle: string;
  ticketTypeId: string;
  source: 'Manual' | 'Comp';
  notify: boolean;
  staffOverride: boolean;
};

type Errors = Partial<Record<'fullName' | 'email' | 'ticketTypeId', string>>;

const full = (t: TicketOption) => t.quantity > 0 && t.remaining <= 0;

function ticketLabel(t: TicketOption) {
  const seats = t.quantity <= 0 ? 'no limit' : full(t) ? 'sold out' : `${fmtNumber(t.remaining)} left`;
  return `${t.name} · ${fmtMoney(t.price, { free: true })} · ${seats}${t.visibility === 'Hidden' ? ' · hidden' : ''}`;
}

const defaultTicket = (tickets: TicketOption[]) =>
  (tickets.find(t => t.visibility === 'Public' && t.state === 'On sale') ?? tickets.find(t => !full(t)) ?? tickets[0])?.id ?? '';

export function AddAttendeeDialog({
  open,
  onOpenChange,
  tickets,
  ticketsLoading,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tickets: TicketOption[];
  ticketsLoading: boolean;
  onAdded: (attendee: AttendeeRow) => void;
}) {
  const create = useCreateAttendee();
  const blank = (): Draft => ({
    fullName: '',
    email: '',
    company: '',
    jobTitle: '',
    ticketTypeId: defaultTicket(tickets),
    source: 'Manual',
    notify: true,
    staffOverride: false,
  });
  const [draft, setDraft] = useState<Draft>(blank);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (open) {
      setDraft(blank());
      setErrors({});
    }
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && !draft.ticketTypeId && tickets.length) setDraft(d => ({ ...d, ticketTypeId: defaultTicket(tickets) }));
  }, [open, tickets, draft.ticketTypeId]);

  const ticket = useMemo(() => tickets.find(t => t.id === draft.ticketTypeId), [tickets, draft.ticketTypeId]);
  const busy = create.isPending;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft(d => ({ ...d, [key]: value }));
    if (key in errors) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const submit = () => {
    const next: Errors = {};
    if (draft.fullName.trim().length < 2) next.fullName = 'Add their full name.';
    if (!EMAIL_RE.test(draft.email.trim())) next.email = 'Add a valid email address.';
    if (!draft.ticketTypeId) next.ticketTypeId = 'Choose a ticket.';
    setErrors(next);
    if (Object.keys(next).length) return;

    create.mutate(
      {
        fullName: draft.fullName,
        email: draft.email,
        company: draft.company || undefined,
        jobTitle: draft.jobTitle || undefined,
        ticketTypeId: draft.ticketTypeId,
        source: draft.source,
        notify: draft.notify,
        staffOverride: draft.staffOverride,
      },
      {
        onSuccess: ({ attendee }) => {
          toast.success(`${firstName(attendee.fullName)} added`, {
            description:
              attendee.status === 'Waitlisted'
                ? `${attendee.ticketName} is sold out, so they’re on the waitlist.`
                : draft.notify
                  ? undefined
                  : 'No confirmation email was sent.',
          });
          onAdded(attendee);
        },
        onError: err => {
          const e = apiError(err);
          if (e.code === 'CONFLICT') setErrors(x => ({ ...x, email: e.message }));
          else toast.error(e.message);
        },
      },
    );
  };

  const priceHint = !ticket
    ? undefined
    : draft.source === 'Comp'
      ? 'Free. Comps don’t count toward revenue.'
      : ticket.price > 0
        ? `Recorded as unpaid at ${fmtMoney(ticket.price)}. Mark it paid from their ticket.`
        : 'This ticket is free.';

  return (
    <Dialog
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      title="Add attendee"
      description="Register someone on their behalf. They get the same ticket and code as everyone else."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={submit}>
            Add attendee
          </Button>
        </>
      }
    >
      <form
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <fieldset disabled={busy} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.fullName}>
              {id => (
                <Input id={id} value={draft.fullName} onChange={e => set('fullName', e.target.value)} invalid={!!errors.fullName} autoComplete="off" autoFocus />
              )}
            </Field>
            <Field label="Email" error={errors.email}>
              {id => (
                <Input id={id} type="email" value={draft.email} onChange={e => set('email', e.target.value)} invalid={!!errors.email} autoComplete="off" />
              )}
            </Field>
            <Field label="Company" optional>
              {id => <Input id={id} value={draft.company} onChange={e => set('company', e.target.value)} />}
            </Field>
            <Field label="Job title" optional>
              {id => <Input id={id} value={draft.jobTitle} onChange={e => set('jobTitle', e.target.value)} />}
            </Field>
          </div>

          <Field label="Ticket" error={errors.ticketTypeId} hint={priceHint}>
            {id => (
              <Select
                id={id}
                value={draft.ticketTypeId}
                onChange={e => set('ticketTypeId', e.target.value)}
                invalid={!!errors.ticketTypeId}
                disabled={ticketsLoading && !tickets.length}
              >
                {ticketsLoading && !tickets.length && <option value="">Loading tickets…</option>}
                {!ticketsLoading && !tickets.length && <option value="">No tickets yet</option>}
                {tickets.map(t => (
                  <option key={t.id} value={t.id}>
                    {ticketLabel(t)}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <div className="flex flex-col gap-1.5">
            <span className="text-meta font-semibold text-ink-2" id="add-source-label">
              Source
            </span>
            <div role="group" aria-labelledby="add-source-label">
              <Segmented
                value={draft.source}
                onChange={v => set('source', v)}
                options={[
                  { value: 'Manual', label: 'Manual' },
                  { value: 'Comp', label: 'Comp' },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-line bg-sunken/50 px-4 py-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="block text-ui font-semibold text-ink">Send confirmation email</span>
                <span className="block text-meta text-ink-3">Their ticket and QR code, or a waitlist note if it’s full.</span>
              </span>
              <Switch checked={draft.notify} onCheckedChange={v => set('notify', v)} label="Send confirmation email" />
            </label>
            <div className="h-px bg-line" />
            <div>
              <Checkbox
                checked={draft.staffOverride}
                onCheckedChange={v => set('staffOverride', v)}
                label={<span className="font-semibold">Confirm even if the ticket is sold out</span>}
              />
              <p className="ml-[28px] mt-0.5 text-meta text-ink-3">
                {ticket && full(ticket)
                  ? `${ticket.name} is sold out. Without this they join the waitlist.`
                  : 'Skips capacity and the sales window. Leave it off to treat them like everyone else.'}
              </p>
            </div>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
