import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { normalizeEmail } from '@project/shared/format';
import { cancelAttendee } from '@project/shared/server/registration';
import { loadSponsorStaff, requireSponsorContact } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({ sponsorId: z.string().min(1), attendeeId: z.string().min(1) });

export const removeSponsorStaff = signedInFn({
  method: 'POST',
  description: 'Take back a sponsor staff pass by cancelling that colleague’s registration',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(Input, raw);
    const sponsor = await requireSponsorContact(context.user.email, input.sponsorId);
    const member = (await loadSponsorStaff(sponsor.id)).find(s => s.attendeeId === input.attendeeId);
    if (!member) throw new ZiteError('That person doesn’t hold one of your passes.', 'NOT_FOUND');
    if (normalizeEmail(member.email) === normalizeEmail(context.user.email)) {
      throw new ZiteError('You can’t remove your own pass here. Write to the event team if your plans change.', 'BAD_REQUEST');
    }
    await cancelAttendee(member.attendeeId);
    return { attendeeId: member.attendeeId };
  });

export type RemoveSponsorStaffInputType = NonNullable<Parameters<typeof removeSponsorStaff>[0]>['data'];
