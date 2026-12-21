import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const deleteSession = signedInFn({
  method: 'POST',
  description: 'Deletes a session from the agenda',
})
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: input }) => {
    const existing = await zite.sessions.findOne({ id: input.id, fields: ['id'] });
    if (existing) {
      // Clear links first so room and speaker counts never see a dangling row.
      await zite.sessions.update({ id: input.id, record: { room: null, speakers: null } });
      await zite.sessions.delete({ id: input.id });
    }
    return { id: input.id };
  });
