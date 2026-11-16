import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EMAIL_RE, firstName } from '@project/shared/format';
import { letters, send } from '@project/shared/server/email';
import { loadSpeakers } from '@project/shared/server/readers';

export default createEndpoint({
  description: 'Emails a speaker the link to their speaker portal and records the invite in Messages',
  inputSchema: z.object({ id: z.string() }),
  outputSchema: z.object({ sent: z.boolean(), reason: z.string().nullable(), invitedAt: z.string() }),
  execute: async ({ input, context }) => {
    const speaker = (await loadSpeakers()).find(s => s.id === input.id);
    if (!speaker) throw new ZiteError('This speaker was deleted. Refresh to see the latest list.', 'NOT_FOUND');
    if (!EMAIL_RE.test(speaker.email)) throw new ZiteError(`Add ${firstName(speaker.fullName)}’s email before sending a portal invite.`, 'BAD_REQUEST');

    const letter = letters.speakerInvite({ fullName: speaker.fullName, sessions: speaker.sessions });
    const result = await send(speaker.email, letter);
    const invitedAt = new Date().toISOString();
    // The runtime sends the display name even though the endpoint user type leaves it out.
    const user = (context.user ?? {}) as { firstName?: string; lastName?: string; name?: string; email?: string };
    const sender = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || user.email || 'The event team';

    await Promise.all([
      zite.speakers.update({ id: speaker.id, record: { invitedAt } }),
      zite.messages.create({
        record: {
          subject: letter.subject,
          body: letter.paragraphs.filter(Boolean).join('\n\n'),
          kind: 'Speaker Invite',
          audience: `Speaker: ${speaker.fullName}`,
          recipients: 1,
          sentAt: invitedAt,
          sentBy: sender,
        },
      }),
    ]);
    return { sent: result.sent, reason: result.reason, invitedAt };
  },
});
