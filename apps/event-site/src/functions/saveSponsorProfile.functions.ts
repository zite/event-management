import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireSponsorContact } from '@project/shared/server/site-public';
import { httpUrl, parseInput } from '@project/shared/server/site-input';

const Input = z.object({
  sponsorId: z.string().min(1),
  website: z.string().trim().max(300),
  description: z.string().trim().max(600, 'Keep the description under 600 characters.'),
  logoUrl: httpUrl.optional(),
});

export const saveSponsorProfile = signedInFn({
  method: 'POST',
  description: 'Save the public profile of the sponsor the signed-in person is the contact for',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(Input, raw);
    const sponsor = await requireSponsorContact(context.user.email, input.sponsorId);
    const website = input.website && !/^https?:\/\//i.test(input.website) ? `https://${input.website}` : input.website;
    await zite.sponsors.update({
      id: sponsor.id,
      record: {
        website,
        description: input.description,
        ...(input.logoUrl ? { logo: [{ url: input.logoUrl, filename: `${sponsor.companyName.replace(/\W+/g, '-').toLowerCase()}-logo.png` }] } : {}),
      },
    });
    return { id: sponsor.id };
  });

export type SaveSponsorProfileInputType = NonNullable<Parameters<typeof saveSponsorProfile>[0]>['data'];
