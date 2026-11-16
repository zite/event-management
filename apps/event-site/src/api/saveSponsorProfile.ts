import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { requireSponsorContact } from '@project/shared/server/site-public';
import { httpUrl, parseInput } from '@project/shared/server/site-input';

const Input = z.object({
  sponsorId: z.string().min(1),
  website: z.string().trim().max(300),
  description: z.string().trim().max(600, 'Keep the description under 600 characters.'),
  logoUrl: httpUrl.optional(),
});

export default createEndpoint({
  description: 'Save the public profile of the sponsor the signed-in person is the contact for',
  authenticated: true,
  inputSchema: Input,
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input: raw, context }) => {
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
  },
});
