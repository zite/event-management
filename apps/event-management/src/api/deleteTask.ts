import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';

const inputSchema = z.object({ id: z.string().min(1) });

export default createEndpoint({
  description: 'Deletes a planning task',
  inputSchema,
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const existing = await zite.tasks.findOne({ id: input.id });
    if (!existing) throw new ZiteError('That task is already gone.', 'NOT_FOUND');
    await zite.tasks.delete({ id: input.id });
    return { id: input.id };
  },
});
