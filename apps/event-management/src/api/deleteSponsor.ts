import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';

export default createEndpoint({
  description: 'Deletes a sponsor; staff already registered on its passes keep their tickets',
  inputSchema: z.object({ id: z.string() }),
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input }) => {
    const existing = await zite.sponsors.findOne({ id: input.id, fields: ['id'] });
    if (existing) await zite.sponsors.delete({ id: input.id });
    return { id: input.id };
  },
});
