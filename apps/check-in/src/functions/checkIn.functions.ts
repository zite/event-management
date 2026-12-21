import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { firstName } from '@project/shared/format';
import { entryRefusal, staffLabel } from '@project/shared/server/checkin-door';
import { parseInput } from '@project/shared/server/checkin-input';
import { attendeeRowSchema } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

const Input = z.object({ id: z.string().min(1) });

export const checkIn = signedInFn({
  method: 'POST',
  description: 'Checks a confirmed attendee in at the door, or returns their existing check-in if they are already in',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(Input, raw, 'Pick someone to check in, then try again.');
    const attendee = await loadAttendee({ id: input.id });
    if (!attendee) throw new ZiteError('We couldn’t find that attendee. Search for them again.', 'NOT_FOUND');

    const refusal = entryRefusal(attendee);
    if (refusal) throw new ZiteError(`${firstName(attendee.fullName)} can’t be checked in. ${refusal.reason}.`, 'BAD_REQUEST');

    if (attendee.checkedInAt) return { ...attendee, wasAlready: true };

    const checkedInAt = new Date().toISOString();
    const checkedInBy = staffLabel(context.user);
    await zite.attendees.update({ id: attendee.id, record: { checkedInAt, checkedInBy } });
    return { ...attendee, checkedInAt, checkedInBy, wasAlready: false };
  });
