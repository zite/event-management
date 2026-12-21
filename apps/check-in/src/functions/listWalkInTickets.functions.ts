import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { findCompTicket, loadTickets } from '@project/shared/server/readers';

export const listWalkInTickets = signedInFn({
  method: 'GET',
  description: 'The tickets a walk-in can be given at the door: public tickets with seats left, plus the complimentary pass',
})
  .validator(z.object({}))
  .handler(async () => {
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
  });
