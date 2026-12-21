import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

const inputSchema = z.object({
  id: z.string().min(1),
  paymentStatus: z.enum(['Paid', 'Unpaid', 'Refunded', 'Free']),
  reference: z.string().max(200).optional(),
});

export const setAttendeePayment = signedInFn({
  method: 'POST',
  description: 'Records whether an attendee has paid, with an optional payment reference',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const before = await loadAttendee({ id: input.id });
    if (!before) throw new ZiteError('This attendee no longer exists. They may have been deleted.', 'NOT_FOUND');

    const record: { paymentStatus: string; paymentReference?: string | null } = { paymentStatus: input.paymentStatus };
    const reference = input.reference?.trim();
    if (reference) record.paymentReference = reference;
    // A reference belongs to a payment; once it is unpaid again it points at nothing.
    else if (input.paymentStatus === 'Unpaid' && before.paymentReference) record.paymentReference = null;

    await zite.attendees.update({ id: input.id, record });
    const after = await loadAttendee({ id: input.id });
    if (!after) throw new ZiteError('The payment was saved but could not be read back. Refresh to see it.', 'NOT_FOUND');
    return after;
  });

export type SetAttendeePaymentInputType = NonNullable<Parameters<typeof setAttendeePayment>[0]>['data'];
