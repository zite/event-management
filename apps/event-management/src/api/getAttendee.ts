import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

const inputSchema = z.object({ id: z.string().min(1) });

export default createEndpoint({
  description: 'Reads one attendee with their ticket, promo code and sponsor',
  inputSchema,
  outputSchema: attendeeRowSchema,
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const attendee = await loadAttendee({ id: input.id });
    if (!attendee) throw new ZiteError('This attendee no longer exists. They may have been deleted.', 'NOT_FOUND');
    return attendee;
  },
});
