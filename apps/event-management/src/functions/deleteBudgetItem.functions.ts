import { z } from 'zod/v3';
import { parseInput } from '@project/shared/server/ops-input';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';

const inputSchema = z.object({ id: z.string().min(1) });

export const deleteBudgetItem = signedInFn({
  method: 'POST',
  description: 'Deletes a budget line',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const existing = await zite.budgetItems.findOne({ id: input.id });
    if (!existing) throw new ZiteError('That budget line is already gone.', 'NOT_FOUND');
    await zite.budgetItems.delete({ id: input.id });
    return { id: input.id };
  });
