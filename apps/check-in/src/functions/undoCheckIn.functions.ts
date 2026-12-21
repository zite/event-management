import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { parseInput } from '@project/shared/server/checkin-input';
import { attendeeRowSchema } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

const Input = z.object({ id: z.string().min(1) });

export const undoCheckIn = signedInFn({
  method: 'POST',
  description: 'Reverses a check-in made by mistake, so the attendee shows as not arrived again',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = parseInput(Input, raw, 'Pick someone whose check-in to undo, then try again.');
    const attendee = await loadAttendee({ id: input.id });
    if (!attendee) throw new ZiteError('We couldn’t find that attendee. Search for them again.', 'NOT_FOUND');
    if (!attendee.checkedInAt) return attendee;
    await zite.attendees.update({ id: attendee.id, record: { checkedInAt: null, checkedInBy: null } });
    return { ...attendee, checkedInAt: null, checkedInBy: '' };
  });
