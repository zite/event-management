import { zite } from 'zitejs/db';
import { daysUntilEvent } from '../event';
import { letters, sendMany } from './email';
import { isEventDay, letterText, logMessage, remindersDue, staffName } from './ops-messaging';

type Staff = Parameters<typeof staffName>[0];

/** Emails the event reminder. `user` is null for the scheduled run. */
export async function runReminders(user: Staff | null, force: boolean): Promise<{ sent: number; skipped: number; recipients: number }> {
  const automatic = !user;
  const daysToGo = daysUntilEvent();
  if (automatic && !(daysToGo === 2 || isEventDay())) return { sent: 0, skipped: 0, recipients: 0 };

  const due = await remindersDue({ force: !automatic && force });
  if (!due.length) return { sent: 0, skipped: 0, recipients: 0 };

  const { sent, skipped } = await sendMany(
    due.map(a => ({ to: a.email, letter: letters.reminder({ fullName: a.name, code: a.code, ticketName: '', daysToGo }) })),
  );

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
    audience: force ? 'All confirmed attendees' : 'Confirmed attendees not yet reminded',
    recipients: due.length,
    sentBy: automatic ? 'Automatic reminder' : staffName(user),
  });
  return { sent, skipped, recipients: due.length };
}
