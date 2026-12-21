import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { registerAttendee } from '@project/shared/server/registration';

const inputSchema = z.object({
  fullName: z.string().max(200),
  email: z.string().max(320),
  company: z.string().max(200).optional(),
  jobTitle: z.string().max(200).optional(),
  phone: z.string().max(60).optional(),
  dietaryNeeds: z.string().max(500).optional(),
  notes: z.string().max(4000).optional(),
  ticketTypeId: z.string().min(1, 'Choose a ticket.'),
  source: z.enum(['Manual', 'Comp']),
  staffOverride: z.boolean().optional(),
  notify: z.boolean().optional(),
});

export const createAttendee = signedInFn({
  method: 'POST',
  description: 'Adds an attendee on behalf of the team, as a manual registration or a comp',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    return registerAttendee({
      fullName: input.fullName,
      email: input.email,
      company: input.company,
      jobTitle: input.jobTitle,
      phone: input.phone,
      dietaryNeeds: input.dietaryNeeds,
      notes: input.notes,
      ticketTypeId: input.ticketTypeId,
      source: input.source,
      staffOverride: input.staffOverride === true,
      notify: input.notify !== false,
    });
  });

export type CreateAttendeeInputType = NonNullable<Parameters<typeof createAttendee>[0]>['data'];
