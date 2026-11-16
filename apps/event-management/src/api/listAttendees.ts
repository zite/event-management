import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { ATTENDEE_COLUMNS, loadTickets, toAttendeeRow } from '@project/shared/server/readers';
import { likeTerm, num } from '@project/shared/server/sql';

const ORDER = {
  name: `LOWER(a."fullName")`,
  registered: `COALESCE(a."registeredAt", a.created_at)`,
} as const;

const inputSchema = z.object({
  q: z.string().max(200).optional(),
  status: z.enum(['Confirmed', 'Waitlisted', 'Cancelled']).optional(),
  ticketId: z.string().optional(),
  payment: z.enum(['Paid', 'Unpaid', 'Free', 'Refunded']).optional(),
  checkedIn: z.enum(['yes', 'no']).optional(),
  sort: z.enum(['name', 'registered']).optional(),
  dir: z.enum(['asc', 'desc']).optional(),
  offset: z.number().int().min(0).optional(),
  limit: z.number().int().min(1).max(500).optional(),
});

export default createEndpoint({
  description: 'Lists attendees matching the filters, one page at a time, with status counts and the tickets to filter by',
  inputSchema,
  outputSchema: z.object({
    rows: z.array(attendeeRowSchema),
    total: z.number(),
    counts: z.object({ all: z.number(), confirmed: z.number(), waitlisted: z.number(), cancelled: z.number() }),
    overall: z.object({ all: z.number(), confirmed: z.number(), waitlisted: z.number(), cancelled: z.number() }),
    tickets: z.array(
      z.object({ id: z.string(), name: z.string(), remaining: z.number(), quantity: z.number(), price: z.number(), visibility: z.string(), state: z.string() }),
    ),
  }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    // Every filter except status: the status counts must respect the rest.
    const where: string[] = [];
    const params: unknown[] = [];
    const bind = (v: unknown) => {
      params.push(v);
      return `$${params.length}`;
    };

    const q = input.q?.trim();
    if (q) {
      const p = bind(likeTerm(q));
      where.push(`(a."fullName" ILIKE ${p} OR a."email" ILIKE ${p} OR a."company" ILIKE ${p} OR a."confirmationCode" ILIKE ${p})`);
    }
    if (input.ticketId) {
      where.push(`EXISTS (SELECT 1 FROM "AttendeesTicketTypes" lt WHERE lt."attendeesId" = a.id AND lt."ticketTypesId" = ${bind(input.ticketId)})`);
    }
    if (input.payment) where.push(`a."paymentStatus" = ${bind(input.payment)}`);
    if (input.checkedIn === 'yes') where.push(`a."checkedInAt" IS NOT NULL`);
    if (input.checkedIn === 'no') where.push(`a."checkedInAt" IS NULL`);

    const baseParams = [...params];
    const baseWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rowWhereParts = [...where];
    if (input.status) rowWhereParts.push(`a."status" = ${bind(input.status)}`);
    const rowWhere = rowWhereParts.length ? `WHERE ${rowWhereParts.join(' AND ')}` : '';

    const orderExpr = ORDER[input.sort ?? 'registered'];
    const dir = (input.dir ?? (input.sort === 'name' ? 'asc' : 'desc')) === 'asc' ? 'ASC' : 'DESC';
    const limit = input.limit ?? 50;
    const offset = input.offset ?? 0;
    const pageParams = [...params, limit, offset];

    const countSelect = `
      SELECT COUNT(*) AS "allTotal",
        COUNT(*) FILTER (WHERE a."status" = 'Confirmed') AS "confirmedTotal",
        COUNT(*) FILTER (WHERE a."status" = 'Waitlisted') AS "waitTotal",
        COUNT(*) FILTER (WHERE a."status" = 'Cancelled') AS "cancelTotal"
      FROM "Attendees" a`;

    const [rowsRes, countsRes, overallRes, tickets] = await Promise.all([
      zite.sql({
        query: `
          SELECT ${ATTENDEE_COLUMNS} FROM "Attendees" a
          ${rowWhere}
          ORDER BY ${orderExpr} ${dir} NULLS LAST, a.id ASC
          LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}
        `,
        params: pageParams,
      }),
      zite.sql({ query: `${countSelect} ${baseWhere}`, params: baseParams }),
      where.length ? zite.sql({ query: countSelect }) : null,
      loadTickets(),
    ]);

    const toCounts = (r: Record<string, unknown> | undefined) => ({
      all: num(r?.allTotal),
      confirmed: num(r?.confirmedTotal),
      waitlisted: num(r?.waitTotal),
      cancelled: num(r?.cancelTotal),
    });
    const counts = toCounts(countsRes.rows[0]);
    const overall = overallRes ? toCounts(overallRes.rows[0]) : counts;
    const statusKey = { Confirmed: 'confirmed', Waitlisted: 'waitlisted', Cancelled: 'cancelled' } as const;

    return {
      rows: rowsRes.rows.map(toAttendeeRow),
      total: input.status ? counts[statusKey[input.status]] : counts.all,
      counts,
      overall,
      tickets: tickets.map(t => ({
        id: t.id,
        name: t.name,
        remaining: t.remaining,
        quantity: t.quantity,
        price: t.price,
        visibility: t.visibility,
        state: t.state,
      })),
    };
  },
});
