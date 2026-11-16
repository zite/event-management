import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { plural } from '@project/shared/format';
import { num, str } from '@project/shared/server/sql';
import { parseInput } from '@project/shared/server/people-schemas';

const inputSchema = z.object({ id: z.string().min(1) });

export default createEndpoint({
  description: 'Deletes a promo code that has never been used',
  inputSchema,
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const { rows } = await zite.sql({
      query: `
        SELECT p."code", (SELECT COUNT(*) FROM "AttendeesPromoCodes" l WHERE l."promoCodesId" = p.id) AS "usedTotal"
        FROM "PromoCodes" p WHERE p.id = $1
      `,
      params: [input.id],
    });
    const promo = rows[0];
    if (!promo) throw new ZiteError('This promo code no longer exists.', 'NOT_FOUND');
    const used = num(promo.usedTotal);
    if (used > 0) {
      throw new ZiteError(
        `${str(promo.code)} has been used by ${plural(used, 'registration')}, so deleting it would lose that history. Turn it off instead.`,
        'CONFLICT',
      );
    }
    await zite.promoCodes.delete({ id: input.id });
    return { id: input.id };
  },
});
