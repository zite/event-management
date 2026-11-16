import { zite } from 'zitejs/db';
import { normalizeEmail } from '../format';
import { ATTENDEE_COLUMNS, loadSpeakers, loadSponsors, toAttendeeRow, type AttendeeRow, type SpeakerRow, type SponsorRow } from './readers';

/**
 * What a signed-in person is to this event, decided by their email alone.
 * Platform roles are optional per org, so the portal never depends on them.
 */
export type PortalIdentity = {
  email: string;
  attendee: AttendeeRow | null;
  speaker: SpeakerRow | null;
  sponsors: SponsorRow[];
};

export async function identityFor(rawEmail: string): Promise<PortalIdentity> {
  const email = normalizeEmail(rawEmail);
  const [attendeeRows, speakers, sponsors] = await Promise.all([
    zite.sql({
      query: `
        SELECT ${ATTENDEE_COLUMNS} FROM "Attendees" a
        WHERE LOWER(a."email") = $1
        ORDER BY CASE a."status" WHEN 'Confirmed' THEN 0 WHEN 'Waitlisted' THEN 1 ELSE 2 END, COALESCE(a."registeredAt", a.created_at) DESC
        LIMIT 1
      `,
      params: [email],
    }),
    loadSpeakers({ email }),
    loadPortalSponsors(email),
  ]);
  return {
    email,
    attendee: attendeeRows.rows[0] ? toAttendeeRow(attendeeRows.rows[0]) : null,
    speaker: speakers.find(s => s.status !== 'Declined') ?? null,
    sponsors,
  };
}

/**
 * Sponsors this email may manage in the portal. A website inquiry creates a
 * Prospect under whatever email the visitor typed, so only a sponsorship the
 * team has moved to Committed or Paid proves the person is the real contact.
 */
export function loadPortalSponsors(email: string): Promise<SponsorRow[]> {
  return loadSponsors({ contactEmail: email, publicOnly: true });
}
