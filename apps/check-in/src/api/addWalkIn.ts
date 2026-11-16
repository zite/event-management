import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { staffLabel } from '@project/shared/server/checkin-door';
import { parseInput } from '@project/shared/server/checkin-input';
import { attendeeRowSchema } from '@project/shared/server/people-schemas';
import { registerAttendee } from '@project/shared/server/registration';

const Input = z.object({
  fullName: z.string().max(200),
  email: z.string().max(320),
  company: z.string().max(200).optional(),
  ticketTypeId: z.string().min(1),
  checkInNow: z.boolean(),
});

export default createEndpoint({
  description: 'Registers someone who turned up without a ticket, emails their confirmation and can check them in on the spot',
  inputSchema: Input,
  outputSchema: z.object({ attendee: attendeeRowSchema, emailed: z.boolean() }),
  execute: async ({ input: raw, context }) => {
    const input = parseInput(Input, raw, 'Add their name, email and a ticket, then try again.');
    return registerAttendee({
      fullName: input.fullName,
      email: input.email,
      company: input.company,
      ticketTypeId: input.ticketTypeId,
      source: 'Walk-in',
      staffOverride: true,
      checkInBy: input.checkInNow ? staffLabel(context.user) : null,
      notify: true,
    });
  },
});
