import { z } from 'zod/v3';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { normalizeCode } from '@project/shared/server/codes';
import { loadAttendee } from '@project/shared/server/readers';
import { hasFeedback } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({
  code: z.string().trim().min(1).max(40),
  rating: z.number().int().min(1, 'Choose a rating from 1 to 5.').max(5),
  recommendScore: z.number().int().min(0).max(10),
  comments: z.string().trim().max(4000).optional(),
});

export const submitFeedback = publicFn({
  method: 'POST',
  description: 'Record an attendee’s feedback on the event, once per ticket',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = parseInput(Input, raw);
    const attendee = await loadAttendee({ code: normalizeCode(input.code) });
    if (!attendee) throw new ZiteError('We couldn’t find a ticket with that code.', 'NOT_FOUND');
    if (attendee.status !== 'Confirmed') throw new ZiteError('Feedback is open to confirmed attendees.', 'FORBIDDEN');
    if (await hasFeedback(attendee.id)) throw new ZiteError('You’ve already sent feedback. Thank you.', 'CONFLICT');
    const created = await zite.feedback.create({
      record: {
        rating: input.rating,
        recommendScore: input.recommendScore,
        attendee: [attendee.id],
        ...(input.comments ? { comments: input.comments } : {}),
      },
    });
    return { id: created.id };
  });

export type SubmitFeedbackInputType = NonNullable<Parameters<typeof submitFeedback>[0]>['data'];
