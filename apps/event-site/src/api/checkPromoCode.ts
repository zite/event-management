import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { loadTickets } from '@project/shared/server/readers';
import { lookupPromo, toPublicTicket, type PublicTicket } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

type PromoResult = {
  ok: boolean;
  code: string;
  discountPercent: number;
  error: string | null;
  /** Ticket ids the discount covers; null means every Public ticket. */
  appliesTo: string[] | null;
  /** Hidden tickets this code makes available. */
  unlocked: PublicTicket[];
};

const Input = z.object({ code: z.string().trim().min(1).max(40), ticketId: z.string().optional() });

export default createEndpoint({
  description: 'Check a promo code: the discount it gives, the tickets it covers and any hidden tickets it unlocks',
  inputSchema: Input,
  outputSchema: z.object({
    ok: z.boolean(),
    code: z.string(),
    discountPercent: z.number(),
    error: z.string().nullable(),
    appliesTo: z.array(z.string()).nullable(),
    unlocked: z.array(
      z.object({ id: z.string(), name: z.string(), description: z.string(), price: z.number(), state: z.string(), remaining: z.number().nullable(), salesStart: z.string().nullable(), salesEnd: z.string().nullable(), hidden: z.boolean() }),
    ),
  }),
  execute: async ({ input: raw }): Promise<PromoResult> => {
    const input = parseInput(Input, raw);
    const promo = await lookupPromo(input.code);
    const empty: PromoResult = { ok: false, error: null, code: input.code.toUpperCase(), discountPercent: 0, appliesTo: null, unlocked: [] };
    if (!promo) return { ...empty, error: 'Enter a code.' };
    if (promo.error) return { ...empty, code: promo.code || empty.code, error: promo.error };

    const tickets = await loadTickets();
    const unlocked = tickets.filter(t => t.visibility === 'Hidden' && promo.ticketIds.includes(t.id)).map(toPublicTicket);
    const appliesTo = promo.ticketIds.length ? promo.ticketIds : null;
    const asked = input.ticketId ? tickets.find(t => t.id === input.ticketId) : undefined;
    const covered = !asked || (appliesTo ? appliesTo.includes(asked.id) : asked.visibility !== 'Hidden');
    const error = !covered && unlocked.length === 0 ? 'That code doesn’t apply to this ticket.' : null;

    return { ok: true, code: promo.code, discountPercent: promo.discountPercent, error, appliesTo, unlocked };
  },
});
