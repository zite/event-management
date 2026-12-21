import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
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

export const addWalkIn = signedInFn({
  method: 'POST',
  description: 'Registers someone who turned up without a ticket, emails their confirmation and can check them in on the spot',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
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
  });

export type AddWalkInInputType = NonNullable<Parameters<typeof addWalkIn>[0]>['data'];
