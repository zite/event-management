import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const deleteSponsor = signedInFn({
  method: 'POST',
  description: 'Deletes a sponsor; staff already registered on its passes keep their tickets',
})
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: input }) => {
    const existing = await zite.sponsors.findOne({ id: input.id, fields: ['id'] });
    if (existing) await zite.sponsors.delete({ id: input.id });
    return { id: input.id };
  });
