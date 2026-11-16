import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { loadPublicSponsors } from '@project/shared/server/site-public';

export default createEndpoint({
  description: 'Sponsorship packages with the spots left in each, and the sponsors already on board',
  inputSchema: z.object({}),
  outputSchema: z.object({
    packages: z.array(
      z.object({
        tier: z.string(),
        price: z.number(),
        spots: z.number(),
        passes: z.number(),
        booth: z.string(),
        summary: z.string(),
        benefits: z.array(z.string()),
        taken: z.number(),
        left: z.number(),
      }),
    ),
    sponsors: z.array(z.object({ id: z.string(), companyName: z.string(), tier: z.string().nullable(), logo: z.string().nullable(), website: z.string(), description: z.string() })),
  }),
  execute: async () => {
    const [packages, sponsors] = await Promise.all([sponsorshipAvailability(), loadPublicSponsors()]);
    return { packages, sponsors };
  },
});
