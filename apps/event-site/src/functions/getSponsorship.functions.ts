import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { loadPublicSponsors } from '@project/shared/server/site-public';

export const getSponsorship = publicFn({
  method: 'GET',
  description: 'Sponsorship packages with the spots left in each, and the sponsors already on board',
})
  .validator(z.object({}))
  .handler(async () => {
    const [packages, sponsors] = await Promise.all([sponsorshipAvailability(), loadPublicSponsors()]);
    return { packages, sponsors };
  });

export type GetSponsorshipOutputType = Awaited<ReturnType<typeof getSponsorship>>;
