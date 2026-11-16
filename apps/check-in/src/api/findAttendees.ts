import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { parseInput } from '@project/shared/server/checkin-input';
import { normalizeCode } from '@project/shared/server/codes';
import { attendeeRowSchema } from '@project/shared/server/people-schemas';
import { ATTENDEE_COLUMNS, toAttendeeRow, type AttendeeRow } from '@project/shared/server/readers';
import { likeTerm, num } from '@project/shared/server/sql';

type DoorSearch = { results: AttendeeRow[]; recent: AttendeeRow[]; arriving: AttendeeRow[]; toArrive: number };

const escapeLike = (s: string) => s.replace(/[\\%_]/g, m => `\\${m}`);

const Input = z.object({ q: z.string().max(200) });

export default createEndpoint({
  description:
    'Searches attendees by name, email, company or confirmation code for the door, best matches first; with no search it suggests recent check-ins and people still to arrive',
  inputSchema: Input,
  outputSchema: z.object({
    results: z.array(attendeeRowSchema),
    recent: z.array(attendeeRowSchema),
    arriving: z.array(attendeeRowSchema),
    toArrive: z.number(),
  }),
  execute: async ({ input: raw }): Promise<DoorSearch> => {
    const input = parseInput(Input, raw, 'Type a name, email, company or code to search.');
    const q = input.q.trim().replace(/\s+/g, ' ');

    if (q.length < 2) {
      const [recentRes, arrivingRes, countRes] = await Promise.all([
        zite.sql({
          query: `
            SELECT ${ATTENDEE_COLUMNS} FROM "Attendees" a
            WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL
            ORDER BY a."checkedInAt" DESC
            LIMIT 6
          `,
        }),
        // Speakers and sponsor staff arrive first to set up, so they lead the list.
        zite.sql({
          query: `
            SELECT ${ATTENDEE_COLUMNS} FROM "Attendees" a
            WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NULL
            ORDER BY CASE a."source" WHEN 'Speaker' THEN 0 WHEN 'Sponsor' THEN 1 ELSE 2 END,
              COALESCE(a."registeredAt", a.created_at) ASC, a.id ASC
            LIMIT 8
          `,
        }),
        zite.sql({
          query: `SELECT COUNT(*) AS "waitingTotal" FROM "Attendees" a WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NULL`,
        }),
      ]);
      return {
        results: [],
        recent: recentRes.rows.map(toAttendeeRow),
        arriving: arrivingRes.rows.map(toAttendeeRow),
        toArrive: num(countRes.rows[0]?.waitingTotal),
      };
    }

    const lower = q.toLowerCase();
    const compact = q.replace(/[^A-Za-z0-9]/g, '');
    const params = [
      likeTerm(q), // $1 anywhere
      normalizeCode(q), // $2 exact code
      lower, // $3 exact name
      `${escapeLike(lower)}%`, // $4 name starts with
      `% ${escapeLike(lower)}%`, // $5 a later word starts with
    ];
    // "fw7k3q" should find FW-7K3Q9M, so codes are also matched without their dash.
    let codeMatch = 'false';
    if (compact.length >= 2) {
      params.push(`%${escapeLike(compact)}%`);
      codeMatch = `REPLACE(a."confirmationCode", '-', '') ILIKE $${params.length}`;
    }
    const { rows } = await zite.sql({
      query: `
        SELECT ${ATTENDEE_COLUMNS},
          CASE
            WHEN a."confirmationCode" = $2 THEN 0
            WHEN LOWER(a."fullName") = $3 THEN 1
            WHEN LOWER(a."fullName") LIKE $4 THEN 2
            WHEN LOWER(a."fullName") LIKE $5 THEN 3
            WHEN LOWER(a."email") LIKE $4 THEN 4
            WHEN ${codeMatch} THEN 5
            ELSE 6
          END AS "matchRank"
        FROM "Attendees" a
        WHERE a."fullName" ILIKE $1 OR a."email" ILIKE $1 OR a."company" ILIKE $1 OR a."confirmationCode" ILIKE $1
          OR ${codeMatch}
        ORDER BY "matchRank" ASC,
          CASE a."status" WHEN 'Confirmed' THEN 0 WHEN 'Waitlisted' THEN 1 ELSE 2 END,
          LOWER(a."fullName") ASC, a.id ASC
        LIMIT 25
      `,
      params,
    });
    return { results: rows.map(toAttendeeRow), recent: [], arriving: [], toArrive: 0 };
  },
});
