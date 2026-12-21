import { CalendarPlus, CalendarDots, CurrencyDollar, Hourglass, Printer } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { fmtMoney } from '@project/shared/format';
import { Button } from '@project/shared/ui';
import { downloadIcs } from '../lib/ics';

type TicketLike = { code: string; status: string; amountDue: number; paymentStatus: string | null };

/** Calendar, print and agenda: what a ticket holder reaches for next. */
export function TicketActions({ ticket, extra }: { ticket: TicketLike; extra?: React.ReactNode }) {
  const url = `${window.location.origin}/ticket/${encodeURIComponent(ticket.code)}`;
  return (
    <div className="print-hide flex flex-wrap gap-2 max-sm:[&>*]:grow">
      {ticket.status !== 'Cancelled' && (
        <Button
          variant="secondary"
          icon={<CalendarPlus size={18} />}
          onClick={() => {
            downloadIcs({ code: ticket.code, url });
            toast.success('Calendar file downloaded');
          }}
        >
          Add to calendar
        </Button>
      )}
      {ticket.status === 'Confirmed' && (
        <Button variant="secondary" icon={<Printer size={18} />} onClick={() => window.print()}>
          Save ticket
        </Button>
      )}
      <Button asChild variant="ghost">
        <Link to="/agenda">
          <CalendarDots size={18} />
          View agenda
        </Link>
      </Button>
      {extra}
    </div>
  );
}

/** Payment and waitlist notes, in plain words. Nothing when there's nothing to say. */
export function TicketNotes({ ticket, emailMasked }: { ticket: TicketLike; emailMasked?: string }) {
  const to = emailMasked ? ` to ${emailMasked}` : '';
  if (ticket.status === 'Waitlisted')
    return (
      <Note icon={<Hourglass size={18} />} tone="warning" title="You’re on the waitlist">
        We’ll email you{emailMasked ? ` at ${emailMasked}` : ''} the moment a seat opens and it’s yours. Nothing to pay unless you get one.
      </Note>
    );
  if (ticket.status === 'Confirmed' && ticket.paymentStatus === 'Unpaid' && ticket.amountDue > 0)
    return (
      <Note icon={<CurrencyDollar size={18} />} tone="neutral" title={`${fmtMoney(ticket.amountDue)} due`}>
        You haven’t been charged. We’ll email payment details{to} before the event.
      </Note>
    );
  return null;
}

function Note({ icon, title, tone, children }: { icon: React.ReactNode; title: string; tone: 'warning' | 'neutral'; children: React.ReactNode }) {
  return (
    <div className="print-hide flex items-start gap-3 rounded-2xl border border-line bg-card p-5">
      <span className={tone === 'warning' ? 'grid size-9 shrink-0 place-items-center rounded-full bg-warning/10 text-warning' : 'grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-ink-2'}>
        {icon}
      </span>
      <div>
        <div className="text-ui font-semibold text-ink">{title}</div>
        <p className="mt-0.5 text-ui text-ink-2">{children}</p>
      </div>
    </div>
  );
}
