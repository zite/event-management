import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { letters, sendMany } from '@project/shared/server/email';
import { feedbackAudience, letterText, logMessage, staffName } from '@project/shared/server/ops-messaging';

export default createEndpoint({
  description: 'Asks attendees to rate the event: checked-in attendees once anyone has checked in, otherwise everyone confirmed',
  inputSchema: z.object({}),
  outputSchema: z.object({ sent: z.number(), skipped: z.number(), recipients: z.number() }),
  execute: async ({ context }) => {
    const { label, recipients } = await feedbackAudience();
    if (!recipients.length) throw new ZiteError('No confirmed attendees yet, so there’s nobody to ask for feedback.', 'BAD_REQUEST');

    const { sent, skipped } = await sendMany(recipients.map(a => ({ to: a.email, letter: letters.feedbackRequest({ fullName: a.name, code: a.code }) })));

    const sample = letters.feedbackRequest({ fullName: recipients[0].name, code: recipients[0].code });
    await logMessage({
      subject: sample.subject,
      body: `${letterText(sample)}\n\nEach email links to the person’s own ticket page, where they rate the event.`,
      kind: 'Feedback Request',
      audience: label,
      recipients: recipients.length,
      sentBy: staffName(context.user),
    });
    return { sent, skipped, recipients: recipients.length };
  },
});
