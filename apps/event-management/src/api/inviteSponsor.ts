import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EMAIL_RE } from '@project/shared/format';
import { letters, send } from '@project/shared/server/email';
import { loadSponsors } from '@project/shared/server/readers';

export default createEndpoint({
  description: 'Emails a sponsor’s contact the link to their sponsor portal and records the invite in Messages',
  inputSchema: z.object({ id: z.string() }),
  outputSchema: z.object({ sent: z.boolean(), reason: z.string().nullable(), invitedAt: z.string() }),
  execute: async ({ input, context }) => {
    const sponsor = (await loadSponsors()).find(s => s.id === input.id);
    if (!sponsor) throw new ZiteError('This sponsor was deleted. Refresh to see the latest board.', 'NOT_FOUND');
    if (!EMAIL_RE.test(sponsor.contactEmail)) throw new ZiteError(`Add a contact email for ${sponsor.companyName} before sending a portal invite.`, 'BAD_REQUEST');

    const letter = letters.sponsorInvite({
      contactName: sponsor.contactName || sponsor.companyName,
      companyName: sponsor.companyName,
      tier: sponsor.tier,
      passes: sponsor.staffPasses,
    });
    const result = await send(sponsor.contactEmail, letter);
    const invitedAt = new Date().toISOString();
    // The runtime sends the display name even though the endpoint user type leaves it out.
    const user = (context.user ?? {}) as { firstName?: string; lastName?: string; name?: string; email?: string };
    const sender = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || user.email || 'The event team';

    await Promise.all([
      zite.sponsors.update({ id: sponsor.id, record: { invitedAt } }),
      zite.messages.create({
        record: {
          subject: letter.subject,
          body: letter.paragraphs.filter(Boolean).join('\n\n'),
          kind: 'Sponsor Invite',
          audience: `Sponsor: ${sponsor.companyName}`,
          recipients: 1,
          sentAt: invitedAt,
          sentBy: sender,
        },
      }),
    ]);
    return { sent: result.sent, reason: result.reason, invitedAt };
  },
});
