import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ATTENDEE_COLUMNS, findCompTicket, loadSponsors, toAttendeeRow, type AttendeeRow } from '@project/shared/server/readers';
import { sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { isoOrNull, str } from '@project/shared/server/sql';

const staff = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  jobTitle: z.string(),
  status: z.string(),
  code: z.string(),
  checkedInAt: z.string().nullable(),
});

export const listSponsors = signedInFn({
  method: 'GET',
  description: 'Every sponsor on the board with its booth staff, plus how many spots each sponsorship package has left',
})
  .validator(z.object({}))
  .handler(async () => {
    const [sponsors, created, staffRes, packages, comp] = await Promise.all([
      loadSponsors(),
      zite.sql({ query: `SELECT s.id, s.created_at AS "createdOn" FROM "Sponsors" s` }),
      zite.sql({
        query: `
          SELECT ${ATTENDEE_COLUMNS}, l."sponsorsId" AS "linkedSponsor"
          FROM "AttendeesSponsors" l
          JOIN "Attendees" a ON a.id = l."attendeesId"
          ORDER BY CASE a."status" WHEN 'Cancelled' THEN 1 ELSE 0 END, a."fullName" ASC
        `,
      }),
      sponsorshipAvailability(),
      findCompTicket(),
    ]);
    const createdOn = new Map(created.rows.map(r => [str(r.id), isoOrNull(r.createdOn)] as [string, string | null]));
    const bySponsor = new Map<string, AttendeeRow[]>();
    for (const r of staffRes.rows) {
      const key = str(r.linkedSponsor);
      if (!bySponsor.has(key)) bySponsor.set(key, []);
      bySponsor.get(key)!.push(toAttendeeRow(r));
    }
    return {
      sponsors: sponsors.map(s => ({
        ...s,
        createdAt: createdOn.get(s.id) ?? null,
        staff: (bySponsor.get(s.id) ?? []).map(a => ({
          id: a.id,
          fullName: a.fullName,
          email: a.email,
          jobTitle: a.jobTitle,
          status: a.checkedInAt && a.status === 'Confirmed' ? 'Checked in' : a.status,
          code: a.code,
          checkedInAt: a.checkedInAt,
        })),
      })),
      packages: packages.map(p => ({ tier: p.tier, price: p.price, spots: p.spots, passes: p.passes, taken: p.taken, left: p.left })),
      hasCompTicket: !!comp,
    };
  });

export type ListSponsorsOutputType = Awaited<ReturnType<typeof listSponsors>>;
