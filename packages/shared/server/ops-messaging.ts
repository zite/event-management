import { zite } from 'zitejs/db';
import { EVENT, dayKey } from '../event';
import { normalizeEmail } from '../format';
import { isDeliverable, type Letter } from './email';
import { isoOrNull, num, str, strOrNull } from './sql';

/**
 * Who a message can go to, and the Messages log every send writes. Recipients
 * are always resolved here, on the server, from the audience key: a client
 * never hands us a list of addresses.
 */

export const AUDIENCE_KEYS = ['confirmed', 'waitlisted', 'notCheckedIn', 'checkedIn', 'ticket', 'speakers', 'sponsors'] as const;
export type AudienceKey = (typeof AUDIENCE_KEYS)[number];

/** Audiences of attendees, who have a ticket a message can link to. */
export const ATTENDEE_AUDIENCES: AudienceKey[] = ['confirmed', 'waitlisted', 'notCheckedIn', 'checkedIn', 'ticket'];

export type Recipient = { name: string; email: string; code: string | null };

export type MessageRow = {
  id: string;
  subject: string;
  body: string;
  kind: string;
  audience: string;
  recipients: number;
  sentAt: string | null;
  sentBy: string;
};

export type MessageKind = 'Announcement' | 'Reminder' | 'Feedback Request' | 'Speaker Invite' | 'Sponsor Invite';

/** One row per address: the same person registered twice still gets one email. */
function dedupe(list: Recipient[]): Recipient[] {
  const seen = new Set<string>();
  const out: Recipient[] = [];
  for (const r of list) {
    const key = normalizeEmail(r.email);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ ...r, email: r.email.trim() });
  }
  return out;
}

type AttendeeFilter = 'confirmed' | 'waitlisted' | 'notCheckedIn' | 'checkedIn';

export type AttendeeRecipient = Recipient & { id: string; code: string; reminderSentAt: string | null; checkedInAt: string | null };

export async function attendeeRecipients(filter: AttendeeFilter, ticketId?: string | null): Promise<AttendeeRecipient[]> {
  const where = [filter === 'waitlisted' ? `a."status" = 'Waitlisted'` : `a."status" = 'Confirmed'`];
  if (filter === 'notCheckedIn') where.push(`a."checkedInAt" IS NULL`);
  if (filter === 'checkedIn') where.push(`a."checkedInAt" IS NOT NULL`);
  const params: unknown[] = [];
  if (ticketId) {
    params.push(ticketId);
    where.push(`EXISTS (SELECT 1 FROM "AttendeesTicketTypes" l WHERE l."attendeesId" = a.id AND l."ticketTypesId" = $1)`);
  }
  const { rows } = await zite.sql({
    query: `
      SELECT a.id, a."fullName", a."email", a."confirmationCode", a."reminderSentAt", a."checkedInAt"
      FROM "Attendees" a
      WHERE ${where.join(' AND ')}
      ORDER BY COALESCE(a."registeredAt", a.created_at) ASC
    `,
    params,
  });
  const list = rows.map(r => ({
    id: str(r.id),
    name: str(r.fullName),
    email: str(r.email),
    code: str(r.confirmationCode),
    reminderSentAt: isoOrNull(r.reminderSentAt),
    checkedInAt: isoOrNull(r.checkedInAt),
  }));
  const seen = new Set<string>();
  return list.filter(r => {
    const key = normalizeEmail(r.email);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function speakerRecipients(): Promise<Recipient[]> {
  const { rows } = await zite.sql({
    query: `SELECT sp."fullName", sp."email" FROM "Speakers" sp WHERE sp."status" = 'Confirmed' ORDER BY sp."fullName" ASC`,
  });
  return dedupe(rows.map(r => ({ name: str(r.fullName), email: str(r.email), code: null })));
}

async function sponsorRecipients(): Promise<Recipient[]> {
  const { rows } = await zite.sql({
    query: `
      SELECT s."contactName", s."companyName", s."contactEmail"
      FROM "Sponsors" s
      WHERE s."status" IN ('Committed', 'Paid')
      ORDER BY s."companyName" ASC
    `,
  });
  return dedupe(rows.map(r => ({ name: str(r.contactName) || str(r.companyName), email: str(r.contactEmail), code: null })));
}

const ATTENDEE_LABEL: Record<AttendeeFilter, string> = {
  confirmed: 'All confirmed attendees',
  waitlisted: 'Waitlisted',
  notCheckedIn: 'Not checked in',
  checkedIn: 'Checked in',
};

/** The people an audience addresses right now, and the words the log records for it. */
export async function resolveAudience(audience: AudienceKey, ticketId?: string | null): Promise<{ label: string; recipients: Recipient[] }> {
  if (audience === 'speakers') return { label: 'Confirmed speakers', recipients: await speakerRecipients() };
  if (audience === 'sponsors') return { label: 'Sponsor contacts', recipients: await sponsorRecipients() };
  if (audience === 'ticket') {
    if (!ticketId) return { label: 'Ticket', recipients: [] };
    const ticket = await zite.ticketTypes.findOne({ id: ticketId });
    if (!ticket) return { label: 'Ticket', recipients: [] };
    return { label: `Ticket: ${ticket.ticketName ?? 'Untitled ticket'}`, recipients: await attendeeRecipients('confirmed', ticketId) };
  }
  return { label: ATTENDEE_LABEL[audience], recipients: await attendeeRecipients(audience) };
}

export const demoCount = (list: { email: string }[]) => list.filter(r => !isDeliverable(r.email)).length;

/**
 * Attendees still owed a reminder. Normally that is everyone confirmed who
 * hasn't had one; on the event day itself, anyone not reminded that day, so
 * the morning-of reminder reaches people who got the two-days-out one.
 */
export async function remindersDue(opts: { force?: boolean } = {}): Promise<AttendeeRecipient[]> {
  const confirmed = await attendeeRecipients('confirmed');
  if (opts.force) return confirmed;
  const today = dayKey(new Date().toISOString());
  const eventDay = isEventDay();
  return confirmed.filter(a => !a.reminderSentAt || (eventDay && dayKey(a.reminderSentAt) !== today));
}

/** True on the first day of the event, in the event's time zone. */
export function isEventDay(now: Date = new Date()): boolean {
  return dayKey(now.toISOString()) === dayKey(EVENT.startsAt);
}

/** Feedback requests go to people who came; before anyone checks in, to everyone confirmed. */
export async function feedbackAudience(): Promise<{ label: string; recipients: AttendeeRecipient[] }> {
  const checkedIn = await attendeeRecipients('checkedIn');
  if (checkedIn.length) return { label: 'Checked-in attendees', recipients: checkedIn };
  return { label: 'All confirmed attendees', recipients: await attendeeRecipients('confirmed') };
}

/** The name the Messages log shows for whoever pressed send. */
export function staffName(user: { email?: string | null; firstName?: string | null; lastName?: string | null } | null | undefined): string {
  if (!user) return 'Automatic';
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  const fallback = (user as { name?: unknown }).name;
  return full || (typeof fallback === 'string' && fallback.trim()) || user.email || 'The event team';
}

/** A letter as plain text for the log, without the greeting (each person got their own). */
export function letterText(letter: Letter, replace: [string, string][] = []): string {
  const parts = [...letter.paragraphs.slice(1), ...(letter.after ?? [])].filter(Boolean);
  let text = parts.join('\n\n');
  for (const [from, to] of replace) if (from) text = text.split(from).join(to);
  return text;
}

export function toMessageRow(r: Record<string, unknown>): MessageRow {
  return {
    id: str(r.id),
    subject: str(r.subject) || 'Untitled message',
    body: str(r.body),
    kind: strOrNull(r.kind) ?? 'Announcement',
    audience: str(r.audience),
    recipients: num(r.recipients),
    sentAt: isoOrNull(r.sentAt) ?? isoOrNull(r.created_at),
    sentBy: str(r.sentBy),
  };
}

export async function logMessage(m: { subject: string; body: string; kind: MessageKind; audience: string; recipients: number; sentBy: string }): Promise<MessageRow> {
  const record = await zite.messages.create({
    record: {
      subject: m.subject.slice(0, 250),
      body: m.body,
      kind: m.kind,
      audience: m.audience,
      recipients: m.recipients,
      sentAt: new Date().toISOString(),
      sentBy: m.sentBy,
    },
  });
  return toMessageRow(record as unknown as Record<string, unknown>);
}
