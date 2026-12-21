import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite, type SpeakersRecordInput } from 'zitejs/db';
import { EMAIL_RE, normalizeEmail } from '@project/shared/format';
import { findCompTicket } from '@project/shared/server/readers';
import { registerAttendee } from '@project/shared/server/registration';
import { httpUrl } from '@project/shared/server/site-input';
import { str } from '@project/shared/server/sql';

const Input = z.object({
  id: z.string().optional(),
  fullName: z.string().trim(),
  email: z.string().trim(),
  jobTitle: z.string().trim(),
  company: z.string().trim(),
  linkedIn: z.string().trim(),
  bio: z.string().trim(),
  status: z.enum(['Invited', 'Confirmed', 'Declined']),
  featured: z.boolean(),
  arrival: z.string().nullable(),
  departure: z.string().nullable(),
  needsHotel: z.boolean(),
  avNeeds: z.string().trim(),
  internalNotes: z.string().trim(),
  /** A new headshot URL, null to remove it; omit to keep the current one. */
  headshotUrl: httpUrl.nullable().optional(),
  /** The full slide list; omit to keep the current one. */
  slides: z.array(z.object({ url: httpUrl, filename: z.string() })).optional(),
});

const validInstant = (v: string | null) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString() : null);

/** A confirmed speaker gets a complimentary pass, once, if their email has none yet. */
async function ensureSpeakerPass(s: { fullName: string; email: string; company: string; jobTitle: string }): Promise<{ issued: boolean; note: string | null }> {
  const email = normalizeEmail(s.email);
  if (!EMAIL_RE.test(email)) return { issued: false, note: 'Add an email to issue their speaker pass.' };
  const { rows } = await zite.sql({
    query: `SELECT a.id FROM "Attendees" a WHERE LOWER(a."email") = $1 AND a."status" <> 'Cancelled' LIMIT 1`,
    params: [email],
  });
  if (rows[0]) return { issued: false, note: null };
  const comp = await findCompTicket();
  if (!comp) return { issued: false, note: 'No free ticket exists for speaker passes. Add a hidden free ticket on the Tickets page.' };
  await registerAttendee({
    fullName: s.fullName,
    email,
    company: s.company,
    jobTitle: s.jobTitle,
    source: 'Speaker',
    ticketTypeId: comp.id,
    staffOverride: true,
    notify: false,
  });
  return { issued: true, note: null };
}

export const saveSpeaker = signedInFn({
  method: 'POST',
  description: 'Creates or updates a speaker; confirming one also issues their complimentary pass',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = Input.parse(raw);
    if (input.fullName.length < 2) throw new ZiteError('Add the speaker’s full name.', 'BAD_REQUEST');
    const email = normalizeEmail(input.email);
    if (email && !EMAIL_RE.test(email)) throw new ZiteError('That email address doesn’t look right.', 'BAD_REQUEST');
    const linkedIn = input.linkedIn && !/^https?:\/\//i.test(input.linkedIn) ? `https://${input.linkedIn}` : input.linkedIn;
    const arrival = validInstant(input.arrival);
    const departure = validInstant(input.departure);
    if (arrival && departure && new Date(departure) < new Date(arrival)) throw new ZiteError('Departure has to be after arrival.', 'BAD_REQUEST');

    if (email) {
      const { rows } = await zite.sql({
        query: `SELECT sp.id, sp."fullName" FROM "Speakers" sp WHERE LOWER(sp."email") = $1 LIMIT 1`,
        params: [email],
      });
      if (rows[0] && str(rows[0].id) !== input.id) throw new ZiteError(`${str(rows[0].fullName)} already uses ${email}.`, 'CONFLICT');
    }

    const record: Partial<SpeakersRecordInput> = {
      fullName: input.fullName,
      email,
      jobTitle: input.jobTitle,
      company: input.company,
      linkedIn,
      bio: input.bio,
      status: input.status,
      featured: input.featured,
      arrival,
      departure,
      needsHotel: input.needsHotel,
      avNeeds: input.avNeeds,
      internalNotes: input.internalNotes,
    };
    if (input.headshotUrl !== undefined) {
      record.headshot = input.headshotUrl ? [{ url: input.headshotUrl, filename: `${input.fullName} headshot` }] : null;
    }
    if (input.slides !== undefined) {
      record.slides = input.slides.length ? input.slides.map(s => ({ url: s.url, filename: s.filename })) : null;
    }

    let id = input.id;
    if (id) {
      const existing = await zite.speakers.findOne({ id, fields: ['id'] });
      if (!existing) throw new ZiteError('This speaker was deleted. Refresh to see the latest list.', 'NOT_FOUND');
      await zite.speakers.update({ id, record });
    } else {
      const created = await zite.speakers.create({ record });
      id = created.id;
    }

    let pass = { issued: false, note: null as string | null };
    if (input.status === 'Confirmed') pass = await ensureSpeakerPass({ fullName: input.fullName, email, company: input.company, jobTitle: input.jobTitle });
    return { id, passIssued: pass.issued, passNote: pass.note };
  });

export type SaveSpeakerInputType = NonNullable<Parameters<typeof saveSpeaker>[0]>['data'];
