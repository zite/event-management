import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { plural } from '@project/shared/format';
import { loadTickets } from '@project/shared/server/readers';
import { num } from '@project/shared/server/sql';
import { parseInput } from '@project/shared/server/people-schemas';

const inputSchema = z.object({ id: z.string().min(1) });

export default createEndpoint({
  description: 'Deletes a ticket nobody holds',
  inputSchema,
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const ticket = (await loadTickets()).find(t => t.id === input.id);
    if (!ticket) throw new ZiteError('This ticket no longer exists.', 'NOT_FOUND');
    const { rows } = await zite.sql({
      query: `
        SELECT COUNT(*) AS "holderTotal" FROM "AttendeesTicketTypes" l
        JOIN "Attendees" a ON a.id = l."attendeesId"
        WHERE l."ticketTypesId" = $1 AND a."status" <> 'Cancelled'
      `,
      params: [input.id],
    });
    const holders = num(rows[0]?.holderTotal);
    if (holders > 0) {
      throw new ZiteError(
        `${plural(holders, 'person', 'people')} ${holders === 1 ? 'holds' : 'hold'} ${ticket.name}. Cancel or move them first, or set the ticket to Hidden to stop new sales.`,
        'CONFLICT',
      );
    }
    await zite.ticketTypes.delete({ id: input.id });
    return { id: input.id };
  },
});
