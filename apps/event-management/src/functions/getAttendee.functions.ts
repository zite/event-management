import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

const inputSchema = z.object({ id: z.string().min(1) });

export const getAttendee = signedInFn({
  method: 'GET',
  description: 'Reads one attendee with their ticket, promo code and sponsor',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const attendee = await loadAttendee({ id: input.id });
    if (!attendee) throw new ZiteError('This attendee no longer exists. They may have been deleted.', 'NOT_FOUND');
    return attendee;
  });
