import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { resendConfirmation } from '@project/shared/server/registration';
import { parseInput } from '@project/shared/server/people-schemas';

const inputSchema = z.object({ id: z.string().min(1) });

export const resendAttendeeEmail = signedInFn({
  method: 'POST',
  description: 'Sends the attendee the email that matches their status again: confirmation, waitlist or cancellation',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => resendConfirmation(parseInput(inputSchema, raw).id));
