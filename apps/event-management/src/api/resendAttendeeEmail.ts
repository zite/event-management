import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { resendConfirmation } from '@project/shared/server/registration';
import { parseInput } from '@project/shared/server/people-schemas';

const inputSchema = z.object({ id: z.string().min(1) });

export default createEndpoint({
  description: 'Sends the attendee the email that matches their status again: confirmation, waitlist or cancellation',
  inputSchema,
  outputSchema: z.object({ sent: z.boolean(), reason: z.string().nullable() }),
  execute: async ({ input: raw }) => resendConfirmation(parseInput(inputSchema, raw).id),
});
