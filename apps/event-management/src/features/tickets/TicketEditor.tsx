import { Warning } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fmtNumber, plural } from '@project/shared/format';
import { Button, CapacityMeter, Field, Input, Segmented, Sheet, Textarea } from '@project/shared/ui';
import { navigate } from '../../lib/router';
import { apiError } from '@project/shared/errors';
import { fromEventInput, toEventInput, zoneLabel } from './eventTime';
import { useSaveTicket, type Ticket } from './queries';

type Draft = {
  name: string;
  description: string;
  price: string;
  quantity: string;
  salesStart: string;
  salesEnd: string;
  visibility: 'Public' | 'Hidden';
};

type Errors = Partial<Record<keyof Draft, string>>;

const toDraft = (t: Ticket | null): Draft => ({
  name: t?.name ?? '',
  description: t?.description ?? '',
  price: t ? String(t.price) : '',
  quantity: t ? String(t.quantity) : '',
  salesStart: toEventInput(t?.salesStart),
  salesEnd: toEventInput(t?.salesEnd),
  visibility: t?.visibility ?? 'Public',
});

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (!d.name.trim()) e.name = 'Give the ticket a name.';
  const price = Number(d.price);
  if (d.price.trim() === '' || !Number.isFinite(price)) e.price = 'Enter a price, or 0 for free.';
  else if (price < 0) e.price = 'Price can’t be negative.';
  const qty = Number(d.quantity);
  if (d.quantity.trim() === '' || !Number.isInteger(qty)) e.quantity = 'Enter a whole number, or 0 for no limit.';
  else if (qty < 0) e.quantity = 'Quantity can’t be negative.';
  const start = d.salesStart ? fromEventInput(d.salesStart) : null;
  const end = d.salesEnd ? fromEventInput(d.salesEnd) : null;
  if (start && end && new Date(end) <= new Date(start)) e.salesEnd = 'Sales must end after they start.';
  return e;
}

export function TicketEditor({
  open,
  ticket,
  onOpenChange,
}: {
  open: boolean;
  /** null for a new ticket. */
  ticket: Ticket | null;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveTicket();
  const [draft, setDraft] = useState<Draft>(() => toDraft(ticket));
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (open) {
      setDraft(toDraft(ticket));
      setErrors({});
    }
  }, [open, ticket]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft(d => ({ ...d, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const busy = save.isPending;
  const sold = ticket?.sold ?? 0;
  const waitlisted = ticket?.waitlisted ?? 0;
  const qty = Number(draft.quantity);
  const qtyValid = draft.quantity.trim() !== '' && Number.isInteger(qty) && qty >= 0;

  const submit = () => {
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) return;
    save.mutate(
      {
        id: ticket?.id,
        name: draft.name,
        description: draft.description,
        price: Number(draft.price),
        quantity: Number(draft.quantity),
        salesStart: draft.salesStart ? fromEventInput(draft.salesStart) : null,
        salesEnd: draft.salesEnd ? fromEventInput(draft.salesEnd) : null,
        visibility: draft.visibility,
      },
      {
        onSuccess: saved => {
          const stillWaiting = saved.waitlisted > 0 && (saved.quantity <= 0 || saved.remaining > 0);
          toast.success(ticket ? `${saved.name} saved` : `${saved.name} added`, {
            description: stillWaiting
              ? `${plural(saved.waitlisted, 'person is', 'people are')} still waitlisted and there are seats now.`
              : undefined,
            action: stillWaiting
              ? { label: 'Review', onClick: () => navigate(`/attendees?status=Waitlisted&ticket=${saved.id}`) }
              : undefined,
          });
          onOpenChange(false);
        },
        onError: err => toast.error(apiError(err).message),
      },
    );
  };

  return (
    <Sheet
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      eyebrow="Tickets"
      title={ticket ? `Edit ${ticket.name}` : 'New ticket'}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={submit}>
            {ticket ? 'Save ticket' : 'Add ticket'}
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
        className="p-6"
      >
        <fieldset disabled={busy} className="flex flex-col gap-5">
          <Field label="Name" error={errors.name}>
            {id => <Input id={id} value={draft.name} onChange={e => set('name', e.target.value)} invalid={!!errors.name} placeholder="General Admission" autoFocus />}
          </Field>
          <Field label="Description" optional hint="Shown on the Event Site under the ticket name.">
            {id => <Textarea id={id} rows={3} value={draft.description} onChange={e => set('description', e.target.value)} placeholder="What’s included" />}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price" error={errors.price} hint="0 makes it free.">
              {id => (
                <span className="relative block">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-body text-ink-3">$</span>
                  <Input
                    id={id}
                    inputMode="decimal"
                    value={draft.price}
                    onChange={e => set('price', e.target.value.replace(/[^0-9.]/g, ''))}
                    invalid={!!errors.price}
                    placeholder="0"
                    className="tabular pl-7"
                  />
                </span>
              )}
            </Field>
            <Field label="Quantity" error={errors.quantity} hint="Seats for confirmed attendees. 0 means no limit.">
              {id => (
                <Input
                  id={id}
                  inputMode="numeric"
                  value={draft.quantity}
                  onChange={e => set('quantity', e.target.value.replace(/[^0-9]/g, ''))}
                  invalid={!!errors.quantity}
                  placeholder="100"
                  className="tabular"
                />
              )}
            </Field>
          </div>

          <div className="rounded-lg border border-line bg-sunken/50 px-4 py-3.5">
            <div className="mb-2.5 text-micro uppercase text-ink-3">Capacity preview</div>
            {qtyValid && qty > 0 ? (
              <CapacityMeter sold={sold} capacity={qty} waitlisted={waitlisted} />
            ) : (
              <p className="text-meta text-ink-2">
                {qtyValid ? `No limit. ${fmtNumber(sold)} sold so far, and nobody is ever waitlisted.` : 'Enter a quantity to see how full it is.'}
              </p>
            )}
            {qtyValid && qty > 0 && qty < sold && (
              <p className="mt-2.5 flex items-start gap-2 text-meta text-warning">
                <Warning size={16} className="mt-px shrink-0" />
                {fmtNumber(sold)} people already hold this ticket. Nobody is cancelled; new registrations go to the waitlist.
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Sales start" optional>
              {id => <Input id={id} type="datetime-local" value={draft.salesStart} onChange={e => set('salesStart', e.target.value)} className="tabular" />}
            </Field>
            <Field label="Sales end" optional error={errors.salesEnd}>
              {id => <Input id={id} type="datetime-local" value={draft.salesEnd} onChange={e => set('salesEnd', e.target.value)} invalid={!!errors.salesEnd} className="tabular" />}
            </Field>
          </div>
          <p className="-mt-3 text-meta text-ink-3">
            Times are in the event’s time zone ({zoneLabel}). Leave start blank to sell now, end blank to sell until the event.
          </p>

          <div className="flex flex-col gap-1.5">
            <span className="text-meta font-semibold text-ink-2" id="ticket-visibility">
              Visibility
            </span>
            <div role="group" aria-labelledby="ticket-visibility">
              <Segmented
                value={draft.visibility}
                onChange={v => set('visibility', v)}
                options={[
                  { value: 'Public', label: 'Public' },
                  { value: 'Hidden', label: 'Hidden' },
                ]}
              />
            </div>
            <p className="text-meta text-ink-3">
              {draft.visibility === 'Public'
                ? 'Listed on the Event Site for anyone to register.'
                : 'Only sold with a promo code linked to it. Staff can still add people to it.'}
            </p>
          </div>

          {ticket && ticket.sold > 0 && (
            <p className="text-meta text-ink-3">
              Price changes apply to new registrations. {ticket.sold === 1 ? 'The person' : `The ${fmtNumber(ticket.sold)} people`} who already
              hold this ticket keep the amount they registered at.
            </p>
          )}
        </fieldset>
      </form>
    </Sheet>
  );
}
