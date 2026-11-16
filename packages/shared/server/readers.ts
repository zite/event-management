import { zite } from 'zitejs/db';
import { attachmentUrl, attachments, isoOrNull, num, str, strOrNull } from './sql';

/* ---------- Tickets ---------- */

export type TicketState = 'On sale' | 'Sold out' | 'Not on sale' | 'Sales ended';

export type TicketRow = {
  id: string;
  name: string;
  description: string;
  price: number;
  quantity: number;
  salesStart: string | null;
  salesEnd: string | null;
  visibility: 'Public' | 'Hidden';
  sortOrder: number;
  sold: number;
  waitlisted: number;
  checkedIn: number;
  revenue: number;
  remaining: number;
  state: TicketState;
};

export function ticketState(t: { quantity: number; sold: number; salesStart: string | null; salesEnd: string | null }, now = new Date()): TicketState {
  if (t.salesStart && new Date(t.salesStart) > now) return 'Not on sale';
  if (t.salesEnd && new Date(t.salesEnd) < now) return 'Sales ended';
  if (t.quantity > 0 && t.sold >= t.quantity) return 'Sold out';
  return 'On sale';
}

export async function loadTickets(): Promise<TicketRow[]> {
  const { rows } = await zite.sql({
    query: `
      WITH counts AS (
        SELECT l."ticketTypesId" AS "ticketId",
          COUNT(*) FILTER (WHERE a."status" = 'Confirmed') AS "soldTotal",
          COUNT(*) FILTER (WHERE a."status" = 'Waitlisted') AS "waitTotal",
          COUNT(*) FILTER (WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL) AS "inTotal",
          COALESCE(SUM(a."amountDue") FILTER (WHERE a."status" = 'Confirmed'), 0) AS "revenueTotal"
        FROM "AttendeesTicketTypes" l
        JOIN "Attendees" a ON a.id = l."attendeesId"
        GROUP BY l."ticketTypesId"
      )
      SELECT t.id, t."ticketName", t."description", t."price", t."quantity", t."salesStart", t."salesEnd",
        t."visibility", t."sortOrder",
        c."soldTotal", c."waitTotal", c."inTotal", c."revenueTotal"
      FROM "TicketTypes" t
      LEFT JOIN counts c ON c."ticketId" = t.id
      ORDER BY t."sortOrder" ASC NULLS LAST, t."price" ASC, t."ticketName" ASC
    `,
  });
  return rows.map(r => {
    const base = {
      id: str(r.id),
      name: str(r.ticketName) || 'Untitled ticket',
      description: str(r.description),
      price: num(r.price),
      quantity: num(r.quantity),
      salesStart: isoOrNull(r.salesStart),
      salesEnd: isoOrNull(r.salesEnd),
      visibility: (str(r.visibility) === 'Hidden' ? 'Hidden' : 'Public') as 'Public' | 'Hidden',
      sortOrder: num(r.sortOrder),
      sold: num(r.soldTotal),
      waitlisted: num(r.waitTotal),
      checkedIn: num(r.inTotal),
      revenue: num(r.revenueTotal),
    };
    return { ...base, remaining: Math.max(0, base.quantity - base.sold), state: ticketState(base) };
  });
}

/* ---------- Agenda ---------- */

export type RoomRow = { id: string; name: string; capacity: number; floor: string; notes: string; sortOrder: number; sessionCount: number };

export type SpeakerChip = { id: string; fullName: string; jobTitle: string; company: string; headshot: string | null; status: string };

export type SessionRow = {
  id: string;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  track: string | null;
  type: string | null;
  status: 'Draft' | 'Published';
  roomId: string | null;
  roomName: string | null;
  speakers: SpeakerChip[];
};

function parseSpeakerList(v: unknown): SpeakerChip[] {
  const list = typeof v === 'string' ? (JSON.parse(v) as unknown[]) : Array.isArray(v) ? v : [];
  return list.map(raw => {
    const s = raw as Record<string, unknown>;
    return {
      id: str(s.id),
      fullName: str(s.fullName),
      jobTitle: str(s.jobTitle),
      company: str(s.company),
      headshot: attachmentUrl(s.headshot),
      status: str(s.status),
    };
  });
}

export async function loadRooms(): Promise<RoomRow[]> {
  const { rows } = await zite.sql({
    query: `
      SELECT r.id, r."roomName", r."capacity", r."floor", r."notes", r."sortOrder",
        (SELECT COUNT(*) FROM "RoomsSessions" rs JOIN "Sessions" ss ON ss.id = rs."sessionsId" WHERE rs."roomsId" = r.id) AS "sessionTotal"
      FROM "Rooms" r
      ORDER BY r."sortOrder" ASC NULLS LAST, r."roomName" ASC
    `,
  });
  return rows.map(r => ({
    id: str(r.id),
    name: str(r.roomName) || 'Untitled room',
    capacity: num(r.capacity),
    floor: str(r.floor),
    notes: str(r.notes),
    sortOrder: num(r.sortOrder),
    sessionCount: num(r.sessionTotal),
  }));
}

export async function loadSessions(opts: { publishedOnly?: boolean } = {}): Promise<SessionRow[]> {
  const { rows } = await zite.sql({
    query: `
      SELECT s.id, s."sessionTitle", s."description", s."startsAt", s."endsAt", s."track", s."type", s."status",
        r.id AS "roomId", r."roomName" AS "roomLabel",
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', sp.id, 'fullName', sp."fullName", 'jobTitle', sp."jobTitle", 'company', sp."company",
            'headshot', sp."headshot", 'status', sp."status"
          ) ORDER BY sp."fullName")
          FROM "SessionsSpeakers" ss JOIN "Speakers" sp ON sp.id = ss."speakersId"
          WHERE ss."sessionsId" = s.id
        ), '[]'::json) AS "speakerList"
      FROM "Sessions" s
      LEFT JOIN LATERAL (
        SELECT rr.id, rr."roomName" FROM "RoomsSessions" rs JOIN "Rooms" rr ON rr.id = rs."roomsId"
        WHERE rs."sessionsId" = s.id LIMIT 1
      ) r ON true
      ${opts.publishedOnly ? `WHERE s."status" = 'Published'` : ''}
      ORDER BY s."startsAt" ASC NULLS LAST, r."roomName" ASC NULLS LAST, s."sessionTitle" ASC
    `,
  });
  return rows.map(r => ({
    id: str(r.id),
    title: str(r.sessionTitle) || 'Untitled session',
    description: str(r.description),
    startsAt: isoOrNull(r.startsAt),
    endsAt: isoOrNull(r.endsAt),
    track: strOrNull(r.track),
    type: strOrNull(r.type),
    status: (str(r.status) === 'Published' ? 'Published' : 'Draft') as 'Draft' | 'Published',
    roomId: strOrNull(r.roomId),
    roomName: strOrNull(r.roomLabel),
    speakers: parseSpeakerList(r.speakerList),
  }));
}

/* ---------- Speakers ---------- */

export type SpeakerRow = {
  id: string;
  fullName: string;
  email: string;
  jobTitle: string;
  company: string;
  bio: string;
  headshot: string | null;
  linkedIn: string;
  status: 'Invited' | 'Confirmed' | 'Declined';
  featured: boolean;
  arrival: string | null;
  departure: string | null;
  needsHotel: boolean;
  avNeeds: string;
  slides: { url: string; filename: string }[];
  invitedAt: string | null;
  internalNotes: string;
  sessions: { id: string; title: string; startsAt: string | null; endsAt: string | null; roomName: string | null; status: string }[];
  /** What the speaker still has to give us, in plain words. */
  missing: string[];
};

export function speakerMissing(s: { bio: string; headshot: string | null; jobTitle: string; arrival: string | null; slides: unknown[] }): string[] {
  const missing: string[] = [];
  if (!s.headshot) missing.push('Headshot');
  if (s.bio.trim().length < 40) missing.push('Bio');
  if (!s.jobTitle.trim()) missing.push('Job title');
  if (!s.arrival) missing.push('Travel');
  if (!s.slides.length) missing.push('Slides');
  return missing;
}

export async function loadSpeakers(opts: { confirmedOnly?: boolean; email?: string } = {}): Promise<SpeakerRow[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.confirmedOnly) where.push(`sp."status" = 'Confirmed'`);
  if (opts.email) {
    params.push(opts.email.trim().toLowerCase());
    where.push(`LOWER(sp."email") = $${params.length}`);
  }
  const { rows } = await zite.sql({
    query: `
      SELECT sp.id, sp."fullName", sp."email", sp."jobTitle", sp."company", sp."bio", sp."headshot", sp."linkedIn",
        sp."status", sp."featured", sp."arrival", sp."departure", sp."needsHotel", sp."avNeeds", sp."slides",
        sp."invitedAt", sp."internalNotes",
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', s.id, 'title', s."sessionTitle", 'startsAt', s."startsAt", 'endsAt', s."endsAt", 'status', s."status",
            'roomName', (SELECT rr."roomName" FROM "RoomsSessions" rs JOIN "Rooms" rr ON rr.id = rs."roomsId" WHERE rs."sessionsId" = s.id LIMIT 1)
          ) ORDER BY s."startsAt")
          FROM "SessionsSpeakers" ss JOIN "Sessions" s ON s.id = ss."sessionsId"
          WHERE ss."speakersId" = sp.id
        ), '[]'::json) AS "sessionList"
      FROM "Speakers" sp
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY sp."featured" DESC NULLS LAST, sp."fullName" ASC
    `,
    params,
  });
  return rows.map(r => {
    const sessionsRaw = typeof r.sessionList === 'string' ? JSON.parse(r.sessionList) : (r.sessionList as unknown[]) ?? [];
    const base = {
      id: str(r.id),
      fullName: str(r.fullName) || 'Unnamed speaker',
      email: str(r.email),
      jobTitle: str(r.jobTitle),
      company: str(r.company),
      bio: str(r.bio),
      headshot: attachmentUrl(r.headshot),
      linkedIn: str(r.linkedIn),
      status: (['Invited', 'Confirmed', 'Declined'].includes(str(r.status)) ? str(r.status) : 'Invited') as SpeakerRow['status'],
      featured: r.featured === true,
      arrival: isoOrNull(r.arrival),
      departure: isoOrNull(r.departure),
      needsHotel: r.needsHotel === true,
      avNeeds: str(r.avNeeds),
      slides: attachments(r.slides),
      invitedAt: isoOrNull(r.invitedAt),
      internalNotes: str(r.internalNotes),
      sessions: (sessionsRaw as Record<string, unknown>[]).map(s => ({
        id: str(s.id),
        title: str(s.title),
        startsAt: isoOrNull(s.startsAt),
        endsAt: isoOrNull(s.endsAt),
        roomName: strOrNull(s.roomName),
        status: str(s.status),
      })),
    };
    return { ...base, missing: speakerMissing(base) };
  });
}

/* ---------- Sponsors ---------- */

export const TIER_ORDER = ['Platinum', 'Gold', 'Silver', 'Community'] as const;

export type SponsorRow = {
  id: string;
  companyName: string;
  tier: string | null;
  amount: number;
  status: 'Prospect' | 'Committed' | 'Paid';
  contactName: string;
  contactEmail: string;
  logo: string | null;
  website: string;
  description: string;
  boothNumber: string;
  staffPasses: number;
  passesUsed: number;
  invitedAt: string | null;
  notes: string;
  source: 'Outreach' | 'Website inquiry';
  inquiryMessage: string;
};

export async function loadSponsors(opts: { publicOnly?: boolean; contactEmail?: string } = {}): Promise<SponsorRow[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.publicOnly) where.push(`s."status" IN ('Committed', 'Paid')`);
  if (opts.contactEmail) {
    params.push(opts.contactEmail.trim().toLowerCase());
    where.push(`LOWER(s."contactEmail") = $${params.length}`);
  }
  const { rows } = await zite.sql({
    query: `
      SELECT s.id, s."companyName", s."tier", s."amount", s."status", s."contactName", s."contactEmail", s."logo",
        s."website", s."description", s."boothNumber", s."staffPasses", s."invitedAt", s."notes",
        s."source", s."inquiryMessage",
        (SELECT COUNT(*) FROM "AttendeesSponsors" l JOIN "Attendees" a ON a.id = l."attendeesId"
          WHERE l."sponsorsId" = s.id AND a."status" <> 'Cancelled') AS "usedTotal"
      FROM "Sponsors" s
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY CASE s."tier" WHEN 'Platinum' THEN 0 WHEN 'Gold' THEN 1 WHEN 'Silver' THEN 2 WHEN 'Community' THEN 3 ELSE 4 END,
        s."amount" DESC NULLS LAST, s."companyName" ASC
    `,
    params,
  });
  return rows.map(r => ({
    id: str(r.id),
    companyName: str(r.companyName) || 'Unnamed sponsor',
    tier: strOrNull(r.tier),
    amount: num(r.amount),
    status: (['Prospect', 'Committed', 'Paid'].includes(str(r.status)) ? str(r.status) : 'Prospect') as SponsorRow['status'],
    contactName: str(r.contactName),
    contactEmail: str(r.contactEmail),
    logo: attachmentUrl(r.logo),
    website: str(r.website),
    description: str(r.description),
    boothNumber: str(r.boothNumber),
    staffPasses: num(r.staffPasses),
    passesUsed: num(r.usedTotal),
    invitedAt: isoOrNull(r.invitedAt),
    notes: str(r.notes),
    source: (str(r.source) === 'Website inquiry' ? 'Website inquiry' : 'Outreach') as SponsorRow['source'],
    inquiryMessage: str(r.inquiryMessage),
  }));
}

/* ---------- Attendees ---------- */

export type AttendeeRow = {
  id: string;
  fullName: string;
  email: string;
  company: string;
  jobTitle: string;
  phone: string;
  status: 'Confirmed' | 'Waitlisted' | 'Cancelled';
  code: string;
  ticketId: string | null;
  ticketName: string | null;
  promoCode: string | null;
  amountDue: number;
  paymentStatus: string | null;
  paymentReference: string;
  source: string | null;
  sponsorId: string | null;
  sponsorName: string | null;
  dietaryNeeds: string;
  checkedInAt: string | null;
  checkedInBy: string;
  registeredAt: string | null;
  notes: string;
};

/** The SELECT list shared by every attendee query; alias the Attendees table as `a`. */
export const ATTENDEE_COLUMNS = `
  a.id, a."fullName", a."email", a."company", a."jobTitle", a."phone", a."status", a."confirmationCode",
  a."amountDue", a."paymentStatus", a."paymentReference", a."source", a."dietaryNeeds", a."checkedInAt",
  a."checkedInBy", COALESCE(a."registeredAt", a.created_at) AS "registeredOn", a."notes",
  (SELECT t.id FROM "AttendeesTicketTypes" l JOIN "TicketTypes" t ON t.id = l."ticketTypesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "ticketId",
  (SELECT t."ticketName" FROM "AttendeesTicketTypes" l JOIN "TicketTypes" t ON t.id = l."ticketTypesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "ticketLabel",
  (SELECT p."code" FROM "AttendeesPromoCodes" l JOIN "PromoCodes" p ON p.id = l."promoCodesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "promoLabel",
  (SELECT s.id FROM "AttendeesSponsors" l JOIN "Sponsors" s ON s.id = l."sponsorsId" WHERE l."attendeesId" = a.id LIMIT 1) AS "sponsorId",
  (SELECT s."companyName" FROM "AttendeesSponsors" l JOIN "Sponsors" s ON s.id = l."sponsorsId" WHERE l."attendeesId" = a.id LIMIT 1) AS "sponsorLabel"
`;

export function toAttendeeRow(r: Record<string, unknown>): AttendeeRow {
  const status = str(r.status);
  return {
    id: str(r.id),
    fullName: str(r.fullName) || 'Unnamed attendee',
    email: str(r.email),
    company: str(r.company),
    jobTitle: str(r.jobTitle),
    phone: str(r.phone),
    status: (status === 'Waitlisted' || status === 'Cancelled' ? status : 'Confirmed') as AttendeeRow['status'],
    code: str(r.confirmationCode),
    ticketId: strOrNull(r.ticketId),
    ticketName: strOrNull(r.ticketLabel),
    promoCode: strOrNull(r.promoLabel),
    amountDue: num(r.amountDue),
    paymentStatus: strOrNull(r.paymentStatus),
    paymentReference: str(r.paymentReference),
    source: strOrNull(r.source),
    sponsorId: strOrNull(r.sponsorId),
    sponsorName: strOrNull(r.sponsorLabel),
    dietaryNeeds: str(r.dietaryNeeds),
    checkedInAt: isoOrNull(r.checkedInAt),
    checkedInBy: str(r.checkedInBy),
    registeredAt: isoOrNull(r.registeredOn),
    notes: str(r.notes),
  };
}

export async function loadAttendee(where: { id?: string; code?: string }): Promise<AttendeeRow | null> {
  const clause = where.id ? 'a.id = $1' : 'a."confirmationCode" = $1';
  const value = where.id ?? where.code;
  if (!value) return null;
  const { rows } = await zite.sql({ query: `SELECT ${ATTENDEE_COLUMNS} FROM "Attendees" a WHERE ${clause} LIMIT 1`, params: [value] });
  return rows[0] ? toAttendeeRow(rows[0]) : null;
}

/**
 * The complimentary pass for speakers, sponsor staff and comps: the first
 * hidden free ticket, falling back to any free ticket.
 */
export async function findCompTicket(): Promise<TicketRow | null> {
  const tickets = await loadTickets();
  return tickets.find(t => t.price === 0 && t.visibility === 'Hidden') ?? tickets.find(t => t.price === 0) ?? null;
}
