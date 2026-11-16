import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { str } from '@project/shared/server/sql';

const Status = z.enum(['Prospect', 'Committed', 'Paid']);

export default createEndpoint({
  description: 'Moves a sponsor between Prospect, Committed and Paid on the board, warning when its package is oversold',
  inputSchema: z.object({ id: z.string(), status: Status }),
  outputSchema: z.object({ id: z.string(), status: z.string(), warning: z.string().nullable() }),
  execute: async ({ input }) => {
    const status = Status.parse(input.status);
    const existing = await zite.sponsors.findOne({ id: input.id, fields: ['id', 'status', 'tier'] });
    if (!existing) throw new ZiteError('This sponsor was deleted. Refresh to see the latest board.', 'NOT_FOUND');
    await zite.sponsors.update({ id: input.id, record: { status } });

    let warning: string | null = null;
    const tier = str(existing.tier);
    if (status !== 'Prospect' && str(existing.status) === 'Prospect' && tier) {
      const pkg = (await sponsorshipAvailability()).find(p => p.tier === tier);
      if (pkg && pkg.taken > pkg.spots) warning = `${tier} is now over its ${pkg.spots} ${pkg.spots === 1 ? 'spot' : 'spots'}`;
    }
    return { id: input.id, status, warning };
  },
});
