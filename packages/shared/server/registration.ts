import { ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EMAIL_RE, normalizeEmail } from '../format';
import { newConfirmationCode } from './codes';
import { letters, send } from './email';
import { loadAttendee, loadTickets, type AttendeeRow, type TicketRow } from './readers';
import { num, str } from './sql';

export type Source = 'Online' | 'Walk-in' | 'Comp' | 'Speaker' | 'Sponsor' | 'Manual';

export type PromoCheck = { id: string; code: string; discountPercent: number } | null;

/**
 * Finds an active promo code that applies to this ticket, or explains why not.
 * A code linked to no tickets is a general discount for Public tickets; a
 * Hidden ticket opens only for a code linked to it by name.
 */
export async function checkPromo(rawCode: string, ticketId: string): Promise<{ promo: PromoCheck; error: string | null }> {
  const code = rawCode.trim();
  if (!code) return { promo: null, error: null };
  const { rows } = await zite.sql({
    query: `
      SELECT p.id, p."code", p."discountPercent", p."maxUses", p."active",
        (SELECT COUNT(*) FROM "AttendeesPromoCodes" l JOIN "Attendees" a ON a.id = l."attendeesId"
          WHERE l."promoCodesId" = p.id AND a."status" <> 'Cancelled') AS "usedTotal",
        (SELECT COUNT(*) FROM "PromoCodesTicketTypes" pt JOIN "TicketTypes" tt ON tt.id = pt."ticketTypesId" WHERE pt."promoCodesId" = p.id) AS "ticketTotal",
        (SELECT COUNT(*) FROM "PromoCodesTicketTypes" pt JOIN "TicketTypes" tt ON tt.id = pt."ticketTypesId" WHERE pt."promoCodesId" = p.id AND pt."ticketTypesId" = $2) AS "matchTotal",
        (SELECT tt."visibility" FROM "TicketTypes" tt WHERE tt.id = $2) AS "ticketVisibility"
      FROM "PromoCodes" p
      WHERE UPPER(p."code") = UPPER($1)
      LIMIT 1
    `,
    params: [code, ticketId],
  });
  const p = rows[0];
  if (!p || p.active !== true) return { promo: null, error: 'That code isn’t valid.' };
  const linked = num(p.matchTotal) > 0;
  if ((num(p.ticketTotal) > 0 || str(p.ticketVisibility) === 'Hidden') && !linked) return { promo: null, error: 'That code doesn’t apply to this ticket.' };
  if (num(p.maxUses) > 0 && num(p.usedTotal) >= num(p.maxUses)) return { promo: null, error: 'That code has been fully used.' };
  return { promo: { id: str(p.id), code: str(p.code), discountPercent: Math.min(100, Math.max(0, num(p.discountPercent))) }, error: null };
}

export function priceAfter(price: number, promo: PromoCheck): number {
  const pct = promo?.discountPercent ?? 0;
  return Math.max(0, Math.round(price * (1 - pct / 100) * 100) / 100);
}

export type RegisterInput = {
  fullName: string;
  email: string;
  company?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
  dietaryNeeds?: string | null;
  ticketTypeId: string;
  promoCode?: string | null;
  source: Source;
  sponsorId?: string | null;
  /** Staff can confirm past capacity and outside the sales window. */
  staffOverride?: boolean;
  /** Check the attendee in as they are created (walk-ins). */
  checkInBy?: string | null;
  notify?: boolean;
  notes?: string | null;
};

export type RegisterResult = { attendee: AttendeeRow; emailed: boolean };

/**
 * The one way an attendee is created. Public registration, staff adds, comps,
 * walk-ins and sponsor staff all come through here so capacity and the
 * waitlist behave the same everywhere.
 */
export async function registerAttendee(input: RegisterInput): Promise<RegisterResult> {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ');
  const email = normalizeEmail(input.email);
  if (fullName.length < 2) throw new ZiteError('Add a full name.', 'BAD_REQUEST');
  if (!EMAIL_RE.test(email)) throw new ZiteError('Add a valid email address.', 'BAD_REQUEST');

  const tickets = await loadTickets();
  const ticket: TicketRow | undefined = tickets.find(t => t.id === input.ticketTypeId);
  if (!ticket) throw new ZiteError('That ticket no longer exists.', 'NOT_FOUND');

  const isPublic = input.source === 'Online' && !input.staffOverride;
  const { promo, error: promoError } = await checkPromo(input.promoCode ?? '', ticket.id);
  if (promoError && isPublic) throw new ZiteError(promoError, 'BAD_REQUEST');

  if (isPublic) {
    if (ticket.state === 'Not on sale') throw new ZiteError(`${ticket.name} isn’t on sale yet.`, 'BAD_REQUEST');
    if (ticket.state === 'Sales ended') throw new ZiteError(`${ticket.name} is no longer on sale.`, 'BAD_REQUEST');
    if (ticket.visibility === 'Hidden' && !promo) throw new ZiteError('This ticket needs a promo code.', 'BAD_REQUEST');
  }

  const existing = await zite.sql({
    query: `SELECT a.id, a."status", a."confirmationCode" FROM "Attendees" a WHERE LOWER(a."email") = $1 AND a."status" <> 'Cancelled' LIMIT 1`,
    params: [email],
  });
  if (existing.rows[0]) {
    throw new ZiteError(
      isPublic
        ? 'This email already has a ticket. Check your inbox for the confirmation, or use a different email.'
        : `${email} is already registered (${str(existing.rows[0].confirmationCode)}).`,
      'CONFLICT',
    );
  }

  const free = input.source === 'Comp' || input.source === 'Speaker' || input.source === 'Sponsor';
  const amountDue = free ? 0 : priceAfter(ticket.price, promo);
  const hasRoom = ticket.quantity <= 0 || ticket.sold < ticket.quantity;
  const status = hasRoom || input.staffOverride ? 'Confirmed' : 'Waitlisted';
  const code = await newConfirmationCode();
  const now = new Date().toISOString();

  // Payments are recorded, not taken. To collect them, create a checkout here
  // when amountDue > 0 and mark the attendee Paid from the payment webhook.
  const paymentStatus = amountDue > 0 ? 'Unpaid' : 'Free';

  const created = await zite.attendees.create({
    record: {
      fullName,
      email,
      company: input.company?.trim() || null,
      jobTitle: input.jobTitle?.trim() || null,
      phone: input.phone?.trim() || null,
      dietaryNeeds: input.dietaryNeeds?.trim() || null,
      ticketType: [ticket.id],
      promoCode: promo ? [promo.id] : null,
      status,
      confirmationCode: code,
      amountDue,
      paymentStatus,
      source: input.source,
      sponsor: input.sponsorId ? [input.sponsorId] : null,
      registeredAt: now,
      checkedInAt: input.checkInBy && status === 'Confirmed' ? now : null,
      checkedInBy: input.checkInBy && status === 'Confirmed' ? input.checkInBy : null,
      notes: input.notes?.trim() || null,
    },
  });

  const attendee = await loadAttendee({ id: created.id });
  if (!attendee) throw new ZiteError('The registration was saved but could not be read back.', 'INTERNAL_ERROR');

  let emailed = false;
  if (input.notify !== false) {
    const letter =
      status === 'Confirmed'
        ? letters.confirmation({ fullName, code, ticketName: ticket.name, amountDue, paymentStatus })
        : letters.waitlisted({ fullName, code, ticketName: ticket.name });
    emailed = (await send(email, letter)).sent;
  }
  return { attendee, emailed };
}

/** Gives the oldest waitlisted attendee on a ticket the free seat, if there is one. */
export async function promoteNextOnWaitlist(ticketId: string): Promise<AttendeeRow | null> {
  const tickets = await loadTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket || (ticket.quantity > 0 && ticket.sold >= ticket.quantity)) return null;
  const { rows } = await zite.sql({
    query: `
      SELECT a.id FROM "Attendees" a
      JOIN "AttendeesTicketTypes" l ON l."attendeesId" = a.id
      WHERE l."ticketTypesId" = $1 AND a."status" = 'Waitlisted'
      ORDER BY COALESCE(a."registeredAt", a.created_at) ASC
      LIMIT 1
    `,
    params: [ticketId],
  });
  if (!rows[0]) return null;
  return confirmFromWaitlist(str(rows[0].id));
}

export async function confirmFromWaitlist(id: string): Promise<AttendeeRow> {
  const before = await loadAttendee({ id });
  if (!before) throw new ZiteError('Attendee not found.', 'NOT_FOUND');
  await zite.attendees.update({ id, record: { status: 'Confirmed' } });
  if (before.status === 'Waitlisted') {
    await send(
      before.email,
      letters.promoted({ fullName: before.fullName, code: before.code, ticketName: before.ticketName ?? 'Event' }),
    );
  }
  return { ...before, status: 'Confirmed' };
}

/** Cancels a registration and hands a confirmed seat to the waitlist. */
export async function cancelAttendee(id: string, opts: { notify?: boolean } = {}): Promise<{ attendee: AttendeeRow; promoted: AttendeeRow | null }> {
  const before = await loadAttendee({ id });
  if (!before) throw new ZiteError('Attendee not found.', 'NOT_FOUND');
  if (before.status === 'Cancelled') return { attendee: before, promoted: null };
  await zite.attendees.update({ id, record: { status: 'Cancelled', checkedInAt: null, checkedInBy: null } });
  if (opts.notify !== false) {
    await send(before.email, letters.cancelled({ fullName: before.fullName, code: before.code, ticketName: before.ticketName ?? 'Event' }));
  }
  const promoted = before.status === 'Confirmed' && before.ticketId ? await promoteNextOnWaitlist(before.ticketId) : null;
  return { attendee: { ...before, status: 'Cancelled', checkedInAt: null }, promoted };
}

/** Resends the email that matches the attendee's current status. */
export async function resendConfirmation(id: string): Promise<{ sent: boolean; reason: string | null }> {
  const a = await loadAttendee({ id });
  if (!a) throw new ZiteError('Attendee not found.', 'NOT_FOUND');
  const base = { fullName: a.fullName, code: a.code, ticketName: a.ticketName ?? 'Event', amountDue: a.amountDue, paymentStatus: a.paymentStatus };
  const letter = a.status === 'Waitlisted' ? letters.waitlisted(base) : a.status === 'Cancelled' ? letters.cancelled(base) : letters.confirmation(base);
  return send(a.email, letter);
}
