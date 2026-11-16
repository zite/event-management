import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { plural } from '@project/shared/format';
import { findCompTicket, loadSponsors } from '@project/shared/server/readers';
import { registerAttendee } from '@project/shared/server/registration';

export default createEndpoint({
  description: 'Registers a sponsor’s booth staff member on one of its complimentary passes',
  inputSchema: z.object({ sponsorId: z.string(), fullName: z.string(), email: z.string(), jobTitle: z.string() }),
  outputSchema: z.object({ id: z.string(), fullName: z.string(), code: z.string(), emailed: z.boolean() }),
  execute: async ({ input }) => {
    const sponsor = (await loadSponsors()).find(s => s.id === input.sponsorId);
    if (!sponsor) throw new ZiteError('This sponsor was deleted. Refresh to see the latest board.', 'NOT_FOUND');
    if (sponsor.passesUsed >= sponsor.staffPasses) {
      throw new ZiteError(
        sponsor.staffPasses === 0
          ? `${sponsor.companyName} has no staff passes. Raise the allowance to add someone.`
          : `${sponsor.companyName} has used all ${plural(sponsor.staffPasses, 'staff pass', 'staff passes')}. Raise the allowance to add someone else.`,
        'CONFLICT',
      );
    }
    const comp = await findCompTicket();
    if (!comp) throw new ZiteError('No free ticket exists for sponsor staff. Add a hidden free ticket on the Tickets page.', 'BAD_REQUEST');

    const { attendee, emailed } = await registerAttendee({
      fullName: input.fullName,
      email: input.email,
      jobTitle: input.jobTitle,
      company: sponsor.companyName,
      source: 'Sponsor',
      sponsorId: sponsor.id,
      ticketTypeId: comp.id,
      staffOverride: true,
    });
    return { id: attendee.id, fullName: attendee.fullName, code: attendee.code, emailed };
  },
});
