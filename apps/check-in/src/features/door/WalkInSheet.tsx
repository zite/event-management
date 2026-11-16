import { Check, UserPlus } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EMAIL_RE, fmtMoney, fmtNumber } from '@project/shared/format';
import { Button, Field, Input, Select, Sheet, Skeleton, Switch } from '@project/shared/ui';
import { errorMessage } from '../../lib/network';
import { useAddWalkIn, useWalkInTickets, type Attendee } from './queries';

type Errors = Partial<Record<'fullName' | 'email' | 'ticket', string>>;

const bigInput = 'h-12 text-[16px]';

/**
 * Someone at the door without a ticket. Registers them through the same path
 * as every other registration (capacity is overridden: they're standing here),
 * emails their confirmation, and checks them in unless told not to.
 */
export function WalkInSheet({
  open,
  initialName,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  initialName?: string;
  onOpenChange: (open: boolean) => void;
  onDone: (a: Attendee) => void;
}) {
  const tickets = useWalkInTickets(open);
  const add = useAddWalkIn();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [checkInNow, setCheckInNow] = useState(true);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setFullName(initialName ?? '');
    setEmail('');
    setCompany('');
    setCheckInNow(true);
    setErrors({});
    add.reset();
    // Reset only when the sheet opens, not when the mutation object changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialName]);

  const list = tickets.data ?? [];
  useEffect(() => {
    if (!list.length) return;
    if (!list.some(t => t.id === ticketId)) setTicketId((list.find(t => !t.isComp) ?? list[0]).id);
  }, [list, ticketId]);

  const submit = () => {
    const next: Errors = {};
    if (fullName.trim().length < 2) next.fullName = 'Add their full name.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Add an email so we can send their ticket.';
    if (!ticketId) next.ticket = 'Pick a ticket.';
    setErrors(next);
    if (Object.keys(next).length) return;
    add.mutate(
      { fullName: fullName.trim(), email: email.trim(), company: company.trim() || undefined, ticketTypeId: ticketId, checkInNow },
      {
        onSuccess: ({ attendee }) => {
          onOpenChange(false);
          onDone(attendee);
        },
        onError: error => {
          const message = errorMessage(error);
          if (/already registered/i.test(message)) setErrors({ email: message });
          else toast.error(message);
        },
      },
    );
  };

  const busy = add.isPending;
  const selected = list.find(t => t.id === ticketId);

  return (
    <Sheet
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      eyebrow="Register at the door"
      title="Walk-in"
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button size="xl" variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            size="xl"
            variant="primary"
            type="submit"
            form="walk-in-form"
            loading={busy}
            icon={checkInNow ? <Check size={20} weight="bold" /> : <UserPlus size={20} />}
          >
            {checkInNow ? 'Register and check in' : 'Register'}
          </Button>
        </div>
      }
    >
      <form
        id="walk-in-form"
        className="flex flex-col gap-5 p-5 sm:p-6"
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={busy} className="flex flex-col gap-5">
          <Field label="Full name" error={errors.fullName}>
            {id => (
              <Input
                id={id}
                className={bigInput}
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                autoComplete="off"
                autoCapitalize="words"
                invalid={!!errors.fullName}
                placeholder="Ava Lindqvist"
              />
            )}
          </Field>
          <Field label="Email" hint="Their confirmation and ticket go here." error={errors.email}>
            {id => (
              <Input
                id={id}
                className={bigInput}
                type="email"
                inputMode="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={e => setEmail(e.target.value)}
                invalid={!!errors.email}
                placeholder="ava@company.com"
              />
            )}
          </Field>
          <Field label="Company" optional>
            {id => <Input id={id} className={bigInput} value={company} onChange={e => setCompany(e.target.value)} autoComplete="off" />}
          </Field>
          <Field
            label="Ticket"
            error={errors.ticket}
            hint={
              selected
                ? selected.isComp
                  ? 'Complimentary pass for speakers, sponsors and guests. Nothing to pay.'
                  : selected.price > 0
                    ? `${fmtMoney(selected.price)} due. They can pay at the registration desk.`
                    : 'Free ticket.'
                : undefined
            }
          >
            {id =>
              tickets.isPending ? (
                <Skeleton className="h-12 w-full" />
              ) : tickets.isError ? (
                <div className="flex h-12 items-center justify-between rounded-md border border-control px-3 text-ui text-ink-2">
                  Tickets didn’t load.
                  <Button size="sm" variant="ghost" onClick={() => tickets.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : list.length === 0 ? (
                <p className="rounded-md border border-line bg-sunken px-3 py-3 text-ui text-ink-2">
                  Every ticket is full and there’s no complimentary pass. Add capacity in Event Management first.
                </p>
              ) : (
                <Select id={id} className={bigInput} value={ticketId} onChange={e => setTicketId(e.target.value)} invalid={!!errors.ticket}>
                  {list.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} · {t.isComp ? 'Comp' : fmtMoney(t.price, { free: true })}
                      {t.unlimited ? '' : ` · ${fmtNumber(t.remaining)} left`}
                    </option>
                  ))}
                </Select>
              )
            }
          </Field>

          <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-sunken/60 px-4 py-3">
            <span>
              <span className="block text-ui font-semibold text-ink">Check in now</span>
              <span className="block text-meta text-ink-3">They’re standing here and going straight in.</span>
            </span>
            <Switch checked={checkInNow} onCheckedChange={setCheckInNow} label="Check in now" />
          </label>
        </fieldset>
      </form>
    </Sheet>
  );
}
