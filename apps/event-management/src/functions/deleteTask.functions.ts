import { z } from 'zod/v3';
import { parseInput } from '@project/shared/server/ops-input';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';

const inputSchema = z.object({ id: z.string().min(1) });

export const deleteTask = signedInFn({
  method: 'POST',
  description: 'Deletes a planning task',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const existing = await zite.tasks.findOne({ id: input.id });
    if (!existing) throw new ZiteError('That task is already gone.', 'NOT_FOUND');
    await zite.tasks.delete({ id: input.id });
    return { id: input.id };
  });
