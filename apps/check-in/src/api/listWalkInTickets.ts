import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { findCompTicket, loadTickets } from '@project/shared/server/readers';

export default createEndpoint({
  description: 'The tickets a walk-in can be given at the door: public tickets with seats left, plus the complimentary pass',
  inputSchema: z.object({}),
  outputSchema: z.array(
    z.object({ id: z.string(), name: z.string(), price: z.number(), remaining: z.number(), unlimited: z.boolean(), isComp: z.boolean() }),
  ),
  execute: async () => {
    const [tickets, comp] = await Promise.all([loadTickets(), findCompTicket()]);
    const open = tickets.filter(t => t.visibility === 'Public' && (t.quantity <= 0 || t.remaining > 0) && t.id !== comp?.id);
    return [...open, ...(comp ? [comp] : [])].map(t => ({
      id: t.id,
      name: t.name,
      price: t.price,
      remaining: t.remaining,
      unlimited: t.quantity <= 0,
      isComp: t.id === comp?.id,
    }));
  },
});
