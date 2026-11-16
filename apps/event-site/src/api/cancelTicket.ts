import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { normalizeEmail } from '@project/shared/format';
import { normalizeCode } from '@project/shared/server/codes';
import { loadAttendee } from '@project/shared/server/readers';
import { cancelAttendee } from '@project/shared/server/registration';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({ code: z.string().trim().min(1).max(40) });

export default createEndpoint({
  description: 'Cancel the signed-in person’s registration by its confirmation code and hand the seat to the waitlist',
  // The code alone opens the ticket page, and it travels in forwarded emails
  // and shared links, so giving the seat away needs the holder's sign-in too.
  authenticated: true,
  inputSchema: Input,
  outputSchema: z.object({ status: z.literal('Cancelled') }),
  execute: async ({ input: raw, context }) => {
    const input = parseInput(Input, raw);
    const me = normalizeEmail(context.user.email);
    if (!me) throw new ZiteError('Sign in with the email you registered with to cancel this ticket.', 'UNAUTHORIZED');
    const attendee = await loadAttendee({ code: normalizeCode(input.code) });
    if (!attendee) throw new ZiteError('We couldn’t find a ticket with that code.', 'NOT_FOUND');
    if (normalizeEmail(attendee.email) !== me) {
      throw new ZiteError('This ticket belongs to a different email. Sign in with the email you registered with to cancel it.', 'FORBIDDEN');
    }
    if (attendee.checkedInAt) throw new ZiteError('You’ve already checked in, so this ticket can’t be cancelled.', 'BAD_REQUEST');
    await cancelAttendee(attendee.id);
    return { status: 'Cancelled' as const };
  },
});
