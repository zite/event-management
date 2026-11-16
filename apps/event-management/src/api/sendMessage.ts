import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { letters, sendMany } from '@project/shared/server/email';
import { AUDIENCE_KEYS, ATTENDEE_AUDIENCES, logMessage, resolveAudience, staffName } from '@project/shared/server/ops-messaging';

const inputSchema = z.object({
  audience: z.enum(AUDIENCE_KEYS),
  ticketId: z.string().optional(),
  subject: z.string().trim().min(1, 'Add a subject.').max(200),
  body: z.string().trim().min(1, 'Write the message first.').max(10000),
  includeTicketLink: z.boolean().optional(),
});

export default createEndpoint({
  description: 'Emails a message to everyone in an audience, resolved on the server, and records it in the Messages log',
  inputSchema,
  outputSchema: z.object({
    sent: z.number(),
    skipped: z.number(),
    recipients: z.number(),
    message: z.object({
      id: z.string(),
      subject: z.string(),
      body: z.string(),
      kind: z.string(),
      audience: z.string(),
      recipients: z.number(),
      sentAt: z.string().nullable(),
      sentBy: z.string(),
    }),
  }),
  execute: async ({ input: raw, context }) => {
    const input = parseInput(inputSchema, raw);
    const subject = input.subject.trim();
    const body = input.body.trim();
    if (!subject) throw new ZiteError('Add a subject before sending.', 'BAD_REQUEST');
    if (!body) throw new ZiteError('Write the message before sending.', 'BAD_REQUEST');
    if (input.audience === 'ticket' && !input.ticketId) throw new ZiteError('Pick which ticket’s attendees should get this.', 'BAD_REQUEST');

    const { label, recipients } = await resolveAudience(input.audience, input.ticketId);
    if (!recipients.length) throw new ZiteError(`No one is in “${label}” right now, so there’s nobody to send to.`, 'BAD_REQUEST');

    const withTicket = ATTENDEE_AUDIENCES.includes(input.audience) && input.includeTicketLink === true;
    const { sent, skipped } = await sendMany(
      recipients.map(r => ({
        to: r.email,
        letter: letters.announcement({ fullName: r.name, code: withTicket ? r.code : null, subject, body }),
      })),
    );

    const message = await logMessage({
      subject,
      body,
      kind: 'Announcement',
      audience: label,
      recipients: recipients.length,
      sentBy: staffName(context.user),
    });
    return { sent, skipped, recipients: recipients.length, message };
  },
});
