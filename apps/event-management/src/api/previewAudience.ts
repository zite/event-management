import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint } from 'zitejs/backend';
import { AUDIENCE_KEYS, demoCount, feedbackAudience, remindersDue, resolveAudience } from '@project/shared/server/ops-messaging';

const inputSchema = z.object({
  audience: z.enum([...AUDIENCE_KEYS, 'reminderDue', 'feedbackRequest']),
  ticketId: z.string().optional(),
});

export default createEndpoint({
  description: 'Counts who a message would reach right now, and how many of them are on demo addresses that are recorded but never emailed',
  inputSchema,
  outputSchema: z.object({ count: z.number(), demoCount: z.number(), label: z.string(), sampleName: z.string().nullable() }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const { label, recipients } =
      input.audience === 'reminderDue'
        ? { label: 'Confirmed attendees without a reminder', recipients: await remindersDue() }
        : input.audience === 'feedbackRequest'
          ? await feedbackAudience()
          : await resolveAudience(input.audience, input.ticketId);
    return {
      count: recipients.length,
      demoCount: demoCount(recipients),
      label,
      sampleName: recipients.find(r => r.name.trim())?.name ?? null,
    };
  },
});
