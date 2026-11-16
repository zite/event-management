import { ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { normalizeEmail } from '../format';
import { loadPortalSponsors } from './portal';
import { loadSponsors, type SponsorRow, type TicketRow, type TicketState } from './readers';
import { num, str } from './sql';

/**
 * Shapes for the public Event Site. Everything here is safe to hand to an
 * anonymous visitor: no emails, amounts, sold counts or internal notes.
 */

export type PublicTicket = {
  id: string;
  name: string;
  description: string;
  price: number;
  state: TicketState;
  /** Seats left, or null when the ticket has no cap. */
  remaining: number | null;
  salesStart: string | null;
  salesEnd: string | null;
  hidden: boolean;
};

export function toPublicTicket(t: TicketRow): PublicTicket {
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    price: t.price,
    state: t.state,
    remaining: t.quantity > 0 ? t.remaining : null,
    salesStart: t.salesStart,
    salesEnd: t.salesEnd,
    hidden: t.visibility === 'Hidden',
  };
}

export type PublicSponsor = {
  id: string;
  companyName: string;
  tier: string | null;
  logo: string | null;
  website: string;
  description: string;
};

export function toPublicSponsor(s: SponsorRow): PublicSponsor {
  return { id: s.id, companyName: s.companyName, tier: s.tier, logo: s.logo, website: s.website, description: s.description };
}

export async function loadPublicSponsors(): Promise<PublicSponsor[]> {
  return (await loadSponsors({ publicOnly: true })).map(toPublicSponsor);
}

/** "a***@rivetworks.example": enough to recognise, not enough to harvest. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!user || !domain) return '';
  return `${user[0]}${'*'.repeat(Math.min(3, Math.max(1, user.length - 1)))}@${domain}`;
}

export type PromoLookup = {
  id: string;
  code: string;
  discountPercent: number;
  /** Ticket ids the code is limited to; empty means every Public ticket. */
  ticketIds: string[];
  error: string | null;
};

/** A promo code with the tickets it covers, or the reason it can't be used. */
export async function lookupPromo(rawCode: string): Promise<PromoLookup | null> {
  const code = rawCode.trim();
  if (!code) return null;
  const { rows } = await zite.sql({
    query: `
      SELECT p.id, p."code", p."discountPercent", p."maxUses", p."active",
        (SELECT COUNT(*) FROM "AttendeesPromoCodes" l JOIN "Attendees" a ON a.id = l."attendeesId"
          WHERE l."promoCodesId" = p.id AND a."status" <> 'Cancelled') AS "usedTotal",
        COALESCE((SELECT json_agg(pt."ticketTypesId") FROM "PromoCodesTicketTypes" pt WHERE pt."promoCodesId" = p.id), '[]'::json) AS "ticketList"
      FROM "PromoCodes" p
      WHERE UPPER(p."code") = UPPER($1)
      LIMIT 1
    `,
    params: [code],
  });
  const p = rows[0];
  if (!p || p.active !== true) return { id: '', code: code.toUpperCase(), discountPercent: 0, ticketIds: [], error: 'That code isn’t valid.' };
  const list = typeof p.ticketList === 'string' ? (JSON.parse(p.ticketList) as unknown[]) : Array.isArray(p.ticketList) ? p.ticketList : [];
  const used = num(p.maxUses) > 0 && num(p.usedTotal) >= num(p.maxUses);
  return {
    id: str(p.id),
    code: str(p.code),
    discountPercent: Math.min(100, Math.max(0, num(p.discountPercent))),
    ticketIds: list.map(v => str(v)).filter(Boolean),
    error: used ? 'That code has been fully used.' : null,
  };
}

/** True when the attendee has already left event feedback. */
export async function hasFeedback(attendeeId: string): Promise<boolean> {
  const { rows } = await zite.sql({
    query: `SELECT COUNT(*) AS "feedbackTotal" FROM "AttendeesFeedback" l WHERE l."attendeesId" = $1`,
    params: [attendeeId],
  });
  return num(rows[0]?.feedbackTotal) > 0;
}

/** The sponsor the signed-in person is the contact for, or FORBIDDEN. */
export async function requireSponsorContact(rawEmail: string | null | undefined, sponsorId: string): Promise<SponsorRow> {
  const email = normalizeEmail(rawEmail);
  if (!email) throw new ZiteError('Sign in to manage your sponsorship.', 'UNAUTHORIZED');
  const sponsor = (await loadPortalSponsors(email)).find(s => s.id === sponsorId);
  if (!sponsor) throw new ZiteError('Only the sponsor’s contact can make this change.', 'FORBIDDEN');
  return sponsor;
}

export type StaffMember = {
  attendeeId: string;
  fullName: string;
  email: string;
  jobTitle: string;
  code: string;
  status: 'Confirmed' | 'Waitlisted' | 'Cancelled';
  checkedIn: boolean;
};

/** Everyone holding one of this sponsor's staff passes, oldest first. */
export async function loadSponsorStaff(sponsorId: string): Promise<StaffMember[]> {
  const { rows } = await zite.sql({
    query: `
      SELECT a.id, a."fullName", a."email", a."jobTitle", a."confirmationCode", a."status", a."checkedInAt"
      FROM "AttendeesSponsors" l
      JOIN "Attendees" a ON a.id = l."attendeesId"
      WHERE l."sponsorsId" = $1 AND a."status" <> 'Cancelled'
      ORDER BY COALESCE(a."registeredAt", a.created_at) ASC
    `,
    params: [sponsorId],
  });
  return rows.map(r => {
    const status = str(r.status);
    return {
      attendeeId: str(r.id),
      fullName: str(r.fullName),
      email: str(r.email),
      jobTitle: str(r.jobTitle),
      code: str(r.confirmationCode),
      status: (status === 'Waitlisted' || status === 'Cancelled' ? status : 'Confirmed') as StaffMember['status'],
      checkedIn: r.checkedInAt != null,
    };
  });
}
