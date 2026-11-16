import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EVENT, daysUntilEvent } from '@project/shared/event';
import { letters, sendMany } from '@project/shared/server/email';
import { isEventDay, letterText, logMessage, remindersDue, staffName } from '@project/shared/server/ops-messaging';

const inputSchema = z.object({ force: z.boolean().optional() });

export default createEndpoint({
  description: 'Emails the event reminder to confirmed attendees who have not had one: on its own two days before and on the morning of the event, or now when staff ask',
  inputSchema,
  outputSchema: z.object({ sent: z.number(), skipped: z.number(), recipients: z.number() }),
  schedule: {
    scheduleType: 'recurring',
    schedule: { frequency: 'daily', interval: 1, times: ['09:00'] },
    timezone: EVENT.timezone,
  },
  execute: async ({ input: raw, context }) => {
    const input = parseInput(inputSchema, raw);
    const automatic = !context.user;
    const daysToGo = daysUntilEvent();
    if (automatic && !(daysToGo === 2 || isEventDay())) return { sent: 0, skipped: 0, recipients: 0 };

    const due = await remindersDue({ force: !automatic && input?.force === true });
    if (!due.length) return { sent: 0, skipped: 0, recipients: 0 };

    const { sent, skipped } = await sendMany(
      due.map(a => ({ to: a.email, letter: letters.reminder({ fullName: a.name, code: a.code, ticketName: '', daysToGo }) })),
    );

    // Stamp everyone addressed, demo addresses included, so no one is reminded twice for the same run.
    const stamp = new Date().toISOString();
    for (let i = 0; i < due.length; i += 8) {
      await Promise.all(due.slice(i, i + 8).map(a => zite.attendees.update({ id: a.id, record: { reminderSentAt: stamp } })));
    }

    const sample = letters.reminder({ fullName: due[0].name, code: due[0].code, ticketName: '', daysToGo });
    await logMessage({
      subject: sample.subject,
      body: letterText(sample, [
        [`(code ${due[0].code})`, '(each person’s own code)'],
        [due[0].code, 'their code'],
      ]),
      kind: 'Reminder',
      audience: input?.force ? 'All confirmed attendees' : 'Confirmed attendees not yet reminded',
      recipients: due.length,
      sentBy: automatic ? 'Automatic reminder' : staffName(context.user),
    });
    return { sent, skipped, recipients: due.length };
  },
});
