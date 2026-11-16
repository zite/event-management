import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { toMessageRow } from '@project/shared/server/ops-messaging';
import { loadTickets } from '@project/shared/server/readers';

const messageSchema = z.object({
  id: z.string(),
  subject: z.string(),
  body: z.string(),
  kind: z.string(),
  audience: z.string(),
  recipients: z.number(),
  sentAt: z.string().nullable(),
  sentBy: z.string(),
});

export default createEndpoint({
  description: 'Lists every message sent to attendees, speakers or sponsors, newest first, with the tickets the composer can target',
  inputSchema: z.object({}),
  outputSchema: z.object({
    messages: z.array(messageSchema),
    tickets: z.array(z.object({ id: z.string(), name: z.string(), confirmed: z.number() })),
  }),
  execute: async () => {
    const [{ rows }, tickets] = await Promise.all([
      zite.sql({
        query: `
          SELECT m.id, m."subject", m."body", m."kind", m."audience", m."recipients", m."sentAt", m."sentBy", m.created_at
          FROM "Messages" m
          ORDER BY COALESCE(m."sentAt", m.created_at) DESC
          LIMIT 500
        `,
      }),
      loadTickets(),
    ]);
    return {
      messages: rows.map(toMessageRow),
      tickets: tickets.map(t => ({ id: t.id, name: t.name, confirmed: t.sold })),
    };
  },
});
