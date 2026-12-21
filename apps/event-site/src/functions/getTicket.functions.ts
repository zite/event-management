import { z } from 'zod/v3';
import { publicFn, ZiteError } from 'zitejs/start';
import { normalizeCode } from '@project/shared/server/codes';
import { loadAttendee } from '@project/shared/server/readers';
import { hasFeedback, maskEmail } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({ code: z.string().trim().min(1).max(40) });

export const getTicket = publicFn({
  method: 'GET',
  description: 'Look up a ticket by its confirmation code, which acts as the holder’s key',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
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
  });

export type GetTicketOutputType = Awaited<ReturnType<typeof getTicket>>;
