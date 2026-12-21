import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { runReminders } from '@project/shared/server/reminders';

export const sendReminders = signedInFn({
  method: 'POST',
  description: 'Emails the event reminder now to confirmed attendees who have not had one, or to everyone confirmed when forced',
})
  .validator(z.object({ force: z.boolean().optional() }))
  .handler(async ({ data, context }) => runReminders(context.user, data.force === true));
