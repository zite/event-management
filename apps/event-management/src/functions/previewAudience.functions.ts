import { z } from 'zod/v3';
import { parseInput } from '@project/shared/server/ops-input';
import { signedInFn } from 'zitejs/start';
import { AUDIENCE_KEYS, demoCount, feedbackAudience, remindersDue, resolveAudience } from '@project/shared/server/ops-messaging';

const inputSchema = z.object({
  audience: z.enum([...AUDIENCE_KEYS, 'reminderDue', 'feedbackRequest']),
  ticketId: z.string().optional(),
});

export const previewAudience = signedInFn({
  method: 'GET',
  description: 'Counts who a message would reach right now, and how many of them are on demo addresses that are recorded but never emailed',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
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
  });

export type PreviewAudienceInputType = NonNullable<Parameters<typeof previewAudience>[0]>['data'];
