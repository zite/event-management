import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { registerAttendee } from '@project/shared/server/registration';
import { parseInput } from '@project/shared/server/site-input';

const optional = z.string().trim().max(200).optional();

const Input = z.object({
  ticketTypeId: z.string().min(1),
  promoCode: z.string().trim().max(40).optional(),
  fullName: z.string().trim().min(2, 'Add your full name.').max(120),
  email: z.string().trim().email('Add a valid email address.').max(200),
  company: optional,
  jobTitle: optional,
  dietaryNeeds: z.string().trim().max(500).optional(),
});

export const register = publicFn({
  method: 'POST',
  description: 'Register for the event with a ticket, or join its waitlist when it is sold out',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = parseInput(Input, raw);
    const { attendee } = await registerAttendee({
      source: 'Online',
      ticketTypeId: input.ticketTypeId,
      promoCode: input.promoCode || null,
      fullName: input.fullName,
      email: input.email,
      company: input.company || null,
      jobTitle: input.jobTitle || null,
      dietaryNeeds: input.dietaryNeeds || null,
    });
    return {
      code: attendee.code,
      status: attendee.status,
      ticketName: attendee.ticketName ?? 'Ticket',
      amountDue: attendee.amountDue,
      paymentStatus: attendee.paymentStatus,
    };
  });

export type RegisterInputType = NonNullable<Parameters<typeof register>[0]>['data'];
