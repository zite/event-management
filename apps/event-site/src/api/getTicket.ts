import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { normalizeCode } from '@project/shared/server/codes';
import { loadAttendee } from '@project/shared/server/readers';
import { hasFeedback, maskEmail } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({ code: z.string().trim().min(1).max(40) });

export default createEndpoint({
  description: 'Look up a ticket by its confirmation code, which acts as the holder’s key',
  inputSchema: Input,
  outputSchema: z.object({
    code: z.string(),
    fullName: z.string(),
    company: z.string(),
    ticketName: z.string(),
    status: z.enum(['Confirmed', 'Waitlisted', 'Cancelled']),
    checkedIn: z.boolean(),
    amountDue: z.number(),
    paymentStatus: z.string().nullable(),
    emailMasked: z.string(),
    feedbackSubmitted: z.boolean(),
  }),
  execute: async ({ input: raw }) => {
    const input = parseInput(Input, raw);
    const attendee = await loadAttendee({ code: normalizeCode(input.code) });
    if (!attendee) throw new ZiteError('We couldn’t find a ticket with that code.', 'NOT_FOUND');
    return {
      code: attendee.code,
      fullName: attendee.fullName,
      company: attendee.company,
      ticketName: attendee.ticketName ?? 'Ticket',
      status: attendee.status,
      checkedIn: !!attendee.checkedInAt,
      amountDue: attendee.amountDue,
      paymentStatus: attendee.paymentStatus,
      emailMasked: maskEmail(attendee.email),
      feedbackSubmitted: await hasFeedback(attendee.id),
    };
  },
});
