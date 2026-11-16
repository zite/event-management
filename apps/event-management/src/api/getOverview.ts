import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EVENT, dayKey } from '@project/shared/event';
import { isSeeded } from '@project/shared/server/seed';
import { loadSessions, loadSpeakers, loadSponsors, loadTickets } from '@project/shared/server/readers';
import { isoOrNull, num, str, strOrNull, ymdOrNull } from '@project/shared/server/sql';

const ticket = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  quantity: z.number(),
  sold: z.number(),
  waitlisted: z.number(),
  revenue: z.number(),
  visibility: z.string(),
  state: z.string(),
});

const MIN_TREND_DAYS = 30;
const MAX_TREND_DAYS = 400;

export default createEndpoint({
  description: 'Everything the Overview page shows: totals, sales trend, tickets and what needs attention',
  inputSchema: z.object({}),
  outputSchema: z.object({
    isEmpty: z.boolean(),
    totals: z.object({
      confirmed: z.number(),
      waitlisted: z.number(),
      cancelled: z.number(),
      checkedIn: z.number(),
      capacity: z.number(),
      revenue: z.number(),
      collected: z.number(),
      unpaidCount: z.number(),
      unpaidAmount: z.number(),
      thisWeek: z.number(),
      lastWeek: z.number(),
    }),
    trend: z.array(z.object({ day: z.string(), count: z.number(), cumulative: z.number() })),
    tickets: z.array(ticket),
    recent: z.array(
      z.object({ id: z.string(), fullName: z.string(), ticketName: z.string().nullable(), status: z.string(), source: z.string().nullable(), registeredAt: z.string().nullable() }),
    ),
    speakers: z.object({
      confirmed: z.number(),
      invited: z.number(),
      declined: z.number(),
      incomplete: z.array(z.object({ id: z.string(), fullName: z.string(), missing: z.array(z.string()) })),
    }),
    sponsors: z.object({ committed: z.number(), paid: z.number(), prospects: z.number(), count: z.number() }),
    tasks: z.object({
      open: z.number(),
      overdue: z.array(z.object({ id: z.string(), task: z.string(), dueDate: z.string().nullable() })),
      dueThisWeek: z.number(),
    }),
    budget: z.object({ planned: z.number(), actual: z.number(), overCount: z.number() }),
    agenda: z.object({ published: z.number(), draft: z.number() }),
  }),
  execute: async () => {
    if (!(await isSeeded())) {
      const { records } = await zite.attendees.findAll({ limit: 1, fields: ['id'] });
      if (records.length === 0) {
        return {
          isEmpty: true,
          totals: { confirmed: 0, waitlisted: 0, cancelled: 0, checkedIn: 0, capacity: 0, revenue: 0, collected: 0, unpaidCount: 0, unpaidAmount: 0, thisWeek: 0, lastWeek: 0 },
          trend: [],
          tickets: [],
          recent: [],
          speakers: { confirmed: 0, invited: 0, declined: 0, incomplete: [] },
          sponsors: { committed: 0, paid: 0, prospects: 0, count: 0 },
          tasks: { open: 0, overdue: [], dueThisWeek: 0 },
          budget: { planned: 0, actual: 0, overCount: 0 },
          agenda: { published: 0, draft: 0 },
        };
      }
    }

    const [tickets, totalsRes, dailyRes, recentRes, speakers, sponsors, tasksRes, budgetRes, sessions] = await Promise.all([
      loadTickets(),
      zite.sql({
        query: `
          SELECT
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed') AS "confirmedTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Waitlisted') AS "waitTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Cancelled') AS "cancelTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL) AS "inTotal",
            COALESCE(SUM(a."amountDue") FILTER (WHERE a."status" = 'Confirmed'), 0) AS "revenueTotal",
            COALESCE(SUM(a."amountDue") FILTER (WHERE a."status" = 'Confirmed' AND a."paymentStatus" = 'Paid'), 0) AS "paidTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed' AND a."paymentStatus" = 'Unpaid') AS "unpaidCountTotal",
            COALESCE(SUM(a."amountDue") FILTER (WHERE a."status" = 'Confirmed' AND a."paymentStatus" = 'Unpaid'), 0) AS "unpaidAmountTotal",
            COUNT(*) FILTER (WHERE a."status" <> 'Cancelled' AND COALESCE(a."registeredAt", a.created_at) >= NOW() - INTERVAL '7 days') AS "weekTotal",
            COUNT(*) FILTER (WHERE a."status" <> 'Cancelled' AND COALESCE(a."registeredAt", a.created_at) >= NOW() - INTERVAL '14 days'
              AND COALESCE(a."registeredAt", a.created_at) < NOW() - INTERVAL '7 days') AS "prevWeekTotal"
          FROM "Attendees" a
        `,
      }),
      zite.sql({
        query: `
          SELECT to_char(COALESCE(a."registeredAt", a.created_at) AT TIME ZONE $1, 'YYYY-MM-DD') AS "dayLabel", COUNT(*) AS "dayTotal"
          FROM "Attendees" a
          WHERE a."status" <> 'Cancelled'
          GROUP BY 1
          ORDER BY 1
        `,
        params: [EVENT.timezone],
      }),
      zite.sql({
        query: `
          SELECT a.id, a."fullName", a."status", a."source", COALESCE(a."registeredAt", a.created_at) AS "registeredOn",
            (SELECT t."ticketName" FROM "AttendeesTicketTypes" l JOIN "TicketTypes" t ON t.id = l."ticketTypesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "ticketLabel"
          FROM "Attendees" a
          ORDER BY COALESCE(a."registeredAt", a.created_at) DESC
          LIMIT 7
        `,
      }),
      loadSpeakers(),
      loadSponsors(),
      zite.sql({
        query: `
          SELECT t.id, t."task", t."dueDate", t."status"
          FROM "Tasks" t
          WHERE t."status" <> 'Done'
          ORDER BY t."dueDate" ASC NULLS LAST
        `,
      }),
      zite.sql({
        query: `
          SELECT COALESCE(SUM(b."planned"), 0) AS "plannedTotal", COALESCE(SUM(b."actual"), 0) AS "actualTotal",
            COUNT(*) FILTER (WHERE COALESCE(b."actual", 0) > COALESCE(b."planned", 0)) AS "overTotal"
          FROM "BudgetItems" b
        `,
      }),
      loadSessions(),
    ]);

    const t = totalsRes.rows[0] ?? {};

    // Cumulative registrations from the first sale to today. Sample data copied
    // into a new workspace keeps its dates, so a fixed "last N days" window
    // would go flat; long spans are bucketed by week to stay readable.
    const byDay = new Map<string, number>(dailyRes.rows.map(r => [str(r.dayLabel), num(r.dayTotal)] as [string, number]));
    const today = new Date();
    const todayKey = dayKey(today.toISOString());
    const firstSale = dailyRes.rows.length ? str(dailyRes.rows[0].dayLabel) : todayKey;
    const startMs = Math.max(
      Date.parse(`${firstSale}T12:00:00Z`) - 2 * 86_400_000,
      today.getTime() - MAX_TREND_DAYS * 86_400_000,
    );
    const spanDays = Math.max(MIN_TREND_DAYS, Math.ceil((today.getTime() - startMs) / 86_400_000));
    const step = spanDays > 120 ? 7 : 1;
    const firstDay = dayKey(new Date(today.getTime() - spanDays * 86_400_000).toISOString());
    let running = dailyRes.rows.filter(r => str(r.dayLabel) < firstDay).reduce((sum, r) => sum + num(r.dayTotal), 0);
    const trend: { day: string; count: number; cumulative: number }[] = [];
    let bucket = 0;
    for (let i = spanDays; i >= 0; i--) {
      const day = dayKey(new Date(today.getTime() - i * 86_400_000).toISOString());
      const count = byDay.get(day) ?? 0;
      running += count;
      bucket += count;
      if (i % step === 0) {
        trend.push({ day, count: bucket, cumulative: running });
        bucket = 0;
      }
    }

    const todayYmd = todayKey;
    const weekAhead = dayKey(new Date(today.getTime() + 7 * 86_400_000).toISOString());
    const openTasks = tasksRes.rows.map(r => ({ id: str(r.id), task: str(r.task), dueDate: ymdOrNull(r.dueDate) }));
    const b = budgetRes.rows[0] ?? {};
    const confirmedSpeakers = speakers.filter(s => s.status === 'Confirmed');

    return {
      isEmpty: false,
      totals: {
        confirmed: num(t.confirmedTotal),
        waitlisted: num(t.waitTotal),
        cancelled: num(t.cancelTotal),
        checkedIn: num(t.inTotal),
        capacity: tickets.filter(x => x.visibility === 'Public').reduce((sum, x) => sum + x.quantity, 0),
        revenue: num(t.revenueTotal),
        collected: num(t.paidTotal),
        unpaidCount: num(t.unpaidCountTotal),
        unpaidAmount: num(t.unpaidAmountTotal),
        thisWeek: num(t.weekTotal),
        lastWeek: num(t.prevWeekTotal),
      },
      trend,
      tickets: tickets.map(x => ({
        id: x.id,
        name: x.name,
        price: x.price,
        quantity: x.quantity,
        sold: x.sold,
        waitlisted: x.waitlisted,
        revenue: x.revenue,
        visibility: x.visibility,
        state: x.state,
      })),
      recent: recentRes.rows.map(r => ({
        id: str(r.id),
        fullName: str(r.fullName),
        ticketName: strOrNull(r.ticketLabel),
        status: str(r.status),
        source: strOrNull(r.source),
        registeredAt: isoOrNull(r.registeredOn),
      })),
      speakers: {
        confirmed: confirmedSpeakers.length,
        invited: speakers.filter(s => s.status === 'Invited').length,
        declined: speakers.filter(s => s.status === 'Declined').length,
        incomplete: confirmedSpeakers.filter(s => s.missing.length > 0).map(s => ({ id: s.id, fullName: s.fullName, missing: s.missing })),
      },
      sponsors: {
        committed: sponsors.filter(s => s.status !== 'Prospect').reduce((sum, s) => sum + s.amount, 0),
        paid: sponsors.filter(s => s.status === 'Paid').reduce((sum, s) => sum + s.amount, 0),
        prospects: sponsors.filter(s => s.status === 'Prospect').length,
        count: sponsors.length,
      },
      tasks: {
        open: openTasks.length,
        overdue: openTasks.filter(x => x.dueDate && x.dueDate < todayYmd),
        dueThisWeek: openTasks.filter(x => x.dueDate && x.dueDate >= todayYmd && x.dueDate <= weekAhead).length,
      },
      budget: { planned: num(b.plannedTotal), actual: num(b.actualTotal), overCount: num(b.overTotal) },
      agenda: { published: sessions.filter(s => s.status === 'Published').length, draft: sessions.filter(s => s.status === 'Draft').length },
    };
  },
});
