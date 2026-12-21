import { createAutomation } from 'zitejs/start';
import { EVENT } from '@project/shared/event';
import { runReminders } from '@project/shared/server/reminders';

export default createAutomation({
  description: 'Emails the event reminder to confirmed attendees who have not had one, two days before and on the morning of the event',
  on: { type: 'schedule', frequency: 'daily', interval: 1, times: ['09:00'], timezone: EVENT.timezone },
  run: async ({ step }) => step.run('send-reminders', () => runReminders(null, false), { retries: 0 }),
});
