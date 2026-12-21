import { z } from 'zod/v3';
import { publicFn, ZiteError } from 'zitejs/start';
import { EVENT } from '@project/shared/event';
import { createSponsorInquiry, sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({
  companyName: z.string().trim().max(120),
  contactName: z.string().trim().max(120),
  contactEmail: z.string().trim().max(200),
  website: z.string().trim().max(300).optional(),
  tier: z.string().trim().max(40),
  message: z.string().trim().max(4000).optional(),
  /** A field people never see. Anything in it means a bot filled the form. */
  website2: z.string().optional(),
});

export const submitSponsorInquiry = publicFn({
  method: 'POST',
  description: 'Send a sponsorship inquiry from the public site; it lands on the Sponsors board as a prospect',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = parseInput(Input, raw);
    if (input.website2) throw new ZiteError('We couldn’t send that. Refresh the page and try again.', 'BAD_REQUEST');
    const pkg = (await sponsorshipAvailability()).find(p => p.tier === input.tier);
    if (pkg && pkg.left <= 0) {
      throw new ZiteError(`${pkg.tier} is taken this year. Choose another package, or write to ${EVENT.organizer.email}.`, 'CONFLICT');
    }
    const { tier } = await createSponsorInquiry({
      companyName: input.companyName,
      contactName: input.contactName,
      contactEmail: input.contactEmail,
      website: input.website || null,
      tier: input.tier,
      message: input.message || null,
    });
    return { tier };
  });

export type SubmitSponsorInquiryInputType = NonNullable<Parameters<typeof submitSponsorInquiry>[0]>['data'];
