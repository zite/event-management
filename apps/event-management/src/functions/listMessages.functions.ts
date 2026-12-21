import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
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

export const listMessages = signedInFn({
  method: 'GET',
  description: 'Lists every message sent to attendees, speakers or sponsors, newest first, with the tickets the composer can target',
})
  .validator(z.object({}))
  .handler(async () => {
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
  });

export type ListMessagesOutputType = Awaited<ReturnType<typeof listMessages>>;
