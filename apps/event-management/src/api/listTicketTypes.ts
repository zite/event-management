import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { ticketRowSchema } from '@project/shared/server/people-schemas';
import { loadTickets } from '@project/shared/server/readers';

export default createEndpoint({
  description: 'Lists every ticket in sort order with sales, waitlist, revenue and on-sale state',
  inputSchema: z.object({}),
  outputSchema: z.array(ticketRowSchema),
  execute: async () => loadTickets(),
});
