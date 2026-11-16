import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { isoOrNull, num, str, strOrNull } from '@project/shared/server/sql';

const THEMES = ['Content', 'Speakers', 'Venue', 'Logistics', 'Networking', 'Food'];
const UNTAGGED = 'Not yet tagged';

export default createEndpoint({
  description: 'Everything the Feedback page shows: each response with its attendee, plus ratings, net promoter score, response rate and themes',
  inputSchema: z.object({}),
  outputSchema: z.object({
    rows: z.array(
      z.object({
        id: z.string(),
        comments: z.string(),
        rating: z.number().nullable(),
        recommendScore: z.number().nullable(),
        theme: z.string().nullable(),
        attendeeName: z.string().nullable(),
        ticketName: z.string().nullable(),
        sessionTitle: z.string().nullable(),
        createdAt: z.string().nullable(),
      }),
    ),
    totals: z.object({
      responses: z.number(),
      rated: z.number(),
      averageRating: z.number().nullable(),
      scored: z.number(),
      promoters: z.number(),
      passives: z.number(),
      detractors: z.number(),
      nps: z.number().nullable(),
      checkedIn: z.number(),
      confirmed: z.number(),
      responseBase: z.number(),
      responseBaseLabel: z.enum(['checked in', 'confirmed']),
      responseRate: z.number().nullable(),
      ratingCounts: z.array(z.object({ rating: z.number(), count: z.number() })),
      themes: z.array(z.object({ theme: z.string(), count: z.number() })),
    }),
  }),
  execute: async () => {
    const [feedback, people] = await Promise.all([
      zite.sql({
        query: `
          SELECT f.id, f."comments", f."rating", f."recommendScore", f."theme", f.created_at AS "createdOn",
            at."fullName" AS "attendeeLabel", at."ticketLabel",
            (SELECT s."sessionTitle" FROM "FeedbackSessions" fs JOIN "Sessions" s ON s.id = fs."sessionsId" WHERE fs."feedbackId" = f.id LIMIT 1) AS "sessionLabel"
          FROM "Feedback" f
          LEFT JOIN LATERAL (
            SELECT a."fullName",
              (SELECT t."ticketName" FROM "AttendeesTicketTypes" l JOIN "TicketTypes" t ON t.id = l."ticketTypesId" WHERE l."attendeesId" = a.id LIMIT 1) AS "ticketLabel"
            FROM "AttendeesFeedback" af JOIN "Attendees" a ON a.id = af."attendeesId"
            WHERE af."feedbackId" = f.id
            LIMIT 1
          ) at ON true
          ORDER BY f.created_at DESC
          LIMIT 2000
        `,
      }),
      zite.sql({
        query: `
          SELECT COUNT(*) FILTER (WHERE a."status" = 'Confirmed') AS "confirmedTotal",
            COUNT(*) FILTER (WHERE a."status" = 'Confirmed' AND a."checkedInAt" IS NOT NULL) AS "inTotal"
          FROM "Attendees" a
        `,
      }),
    ]);

    const rows = feedback.rows.map(r => {
      const rating = r.rating == null || r.rating === '' ? null : Math.min(5, Math.max(0, Math.round(num(r.rating))));
      const score = r.recommendScore == null || r.recommendScore === '' ? null : Math.min(10, Math.max(0, Math.round(num(r.recommendScore))));
      return {
        id: str(r.id),
        comments: str(r.comments).trim(),
        rating: rating || null,
        recommendScore: score,
        theme: strOrNull(r.theme),
        attendeeName: strOrNull(r.attendeeLabel),
        ticketName: strOrNull(r.ticketLabel),
        sessionTitle: strOrNull(r.sessionLabel),
        createdAt: isoOrNull(r.createdOn),
      };
    });

    const rated = rows.filter(r => r.rating != null);
    const scored = rows.filter(r => r.recommendScore != null);
    const promoters = scored.filter(r => (r.recommendScore ?? 0) >= 9).length;
    const detractors = scored.filter(r => (r.recommendScore ?? 0) <= 6).length;
    const p = people.rows[0] ?? {};
    const confirmed = num(p.confirmedTotal);
    const checkedIn = num(p.inTotal);
    const responseBase = checkedIn > 0 ? checkedIn : confirmed;

    const themeCounts = new Map<string, number>();
    for (const r of rows) {
      const key = r.theme && THEMES.includes(r.theme) ? r.theme : r.theme || UNTAGGED;
      themeCounts.set(key, (themeCounts.get(key) ?? 0) + 1);
    }

    return {
      rows,
      totals: {
        responses: rows.length,
        rated: rated.length,
        averageRating: rated.length ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : null,
        scored: scored.length,
        promoters,
        passives: scored.length - promoters - detractors,
        detractors,
        nps: scored.length ? Math.round(((promoters - detractors) / scored.length) * 100) : null,
        checkedIn,
        confirmed,
        responseBase,
        responseBaseLabel: (checkedIn > 0 ? 'checked in' : 'confirmed') as 'checked in' | 'confirmed',
        responseRate: responseBase > 0 ? Math.round((rows.length / responseBase) * 100) : null,
        ratingCounts: [1, 2, 3, 4, 5].map(rating => ({ rating, count: rated.filter(r => r.rating === rating).length })),
        themes: [...themeCounts.entries()]
          .map(([theme, count]) => ({ theme, count }))
          .sort((a, b) => (a.theme === UNTAGGED ? 1 : b.theme === UNTAGGED ? -1 : b.count - a.count || a.theme.localeCompare(b.theme))),
      },
    };
  },
});
