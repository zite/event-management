import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';

export default createEndpoint({
  description: 'Deletes a session from the agenda',
  inputSchema: z.object({ id: z.string() }),
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input }) => {
    const existing = await zite.sessions.findOne({ id: input.id, fields: ['id'] });
    if (existing) {
      // Clear links first so room and speaker counts never see a dangling row.
      await zite.sessions.update({ id: input.id, record: { room: null, speakers: null } });
      await zite.sessions.delete({ id: input.id });
    }
    return { id: input.id };
  },
});
