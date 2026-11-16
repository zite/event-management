import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EVENT, dayKey } from '@project/shared/event';
import { loadTickets } from '@project/shared/server/readers';
import { isoOrNull, num, str, strOrNull } from '@project/shared/server/sql';

export default createEndpoint({
  description: 'Live door numbers: how many confirmed attendees are checked in, per ticket, walk-ins today and the latest check-ins',
  inputSchema: z.object({}),
  outputSchema: z.object({
    checkedIn: z.number(),
    confirmed: z.number(),
    walkIns: z.number(),
    perTicket: z.array(z.object({ id: z.string(), name: z.string(), checkedIn: z.number(), confirmed: z.number() })),
    recent: z.array(
      z.object({ id: z.string(), fullName: z.string(), ticketName: z.string().nullable(), checkedInAt: z.string().nullable(), checkedInBy: z.string() }),
    ),
  }),
  execute: async () => {
    const today = dayKey(new Date().toISOString());
    const [tickets, totalsRes, recentRes] = await Promise.all([
      loadTickets(),
      zite.sql({
        query: `
          SELECT
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed') AS "confirmedTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL) AS "inTotal",
            COUNT(*) FILTER (
              WHERE a."status" <> 'Cancelled' AND a."source" = 'Walk-in'
                AND to_char(COALESCE(a."registeredAt", a.created_at) AT TIME ZONE $1, 'YYYY-MM-DD') = $2
            ) AS "walkInTotal"
          FROM "Attendees" a
        `,
        params: [EVENT.timezone, today],
      }),
      zite.sql({
        query: `
          SELECT a.id, a."fullName", a."checkedInAt", a."checkedInBy",
            (SELECT t."ticketName" FROM "AttendeesTicketTypes" l JOIN "TicketTypes" t ON t.id = l."ticketTypesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "ticketLabel"
          FROM "Attendees" a
          WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL
          ORDER BY a."checkedInAt" DESC
          LIMIT 10
        `,
      }),
    ]);
    const t = totalsRes.rows[0] ?? {};
    return {
      checkedIn: num(t.inTotal),
      confirmed: num(t.confirmedTotal),
      walkIns: num(t.walkInTotal),
      perTicket: tickets
        .filter(x => x.sold > 0 || x.checkedIn > 0)
        .map(x => ({ id: x.id, name: x.name, checkedIn: x.checkedIn, confirmed: x.sold })),
      recent: recentRes.rows.map(r => ({
        id: str(r.id),
        fullName: str(r.fullName) || 'Unnamed attendee',
        ticketName: strOrNull(r.ticketLabel),
        checkedInAt: isoOrNull(r.checkedInAt),
        checkedInBy: str(r.checkedInBy),
      })),
    };
  },
});
