import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { normalizeEmail } from '@project/shared/format';
import { cancelAttendee } from '@project/shared/server/registration';
import { loadSponsorStaff, requireSponsorContact } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({ sponsorId: z.string().min(1), attendeeId: z.string().min(1) });

export default createEndpoint({
  description: 'Take back a sponsor staff pass by cancelling that colleague’s registration',
  authenticated: true,
  inputSchema: Input,
  outputSchema: z.object({ attendeeId: z.string() }),
  execute: async ({ input: raw, context }) => {
    const input = parseInput(Input, raw);
    const sponsor = await requireSponsorContact(context.user.email, input.sponsorId);
    const member = (await loadSponsorStaff(sponsor.id)).find(s => s.attendeeId === input.attendeeId);
    if (!member) throw new ZiteError('That person doesn’t hold one of your passes.', 'NOT_FOUND');
    if (normalizeEmail(member.email) === normalizeEmail(context.user.email)) {
      throw new ZiteError('You can’t remove your own pass here. Write to the event team if your plans change.', 'BAD_REQUEST');
    }
    await cancelAttendee(member.attendeeId);
    return { attendeeId: member.attendeeId };
  },
});
