import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { ticketRowSchema } from '@project/shared/server/people-schemas';
import { loadTickets } from '@project/shared/server/readers';

export const listTicketTypes = signedInFn({
  method: 'GET',
  description: 'Lists every ticket in sort order with sales, waitlist, revenue and on-sale state',
})
  .validator(z.object({}))
  .handler(async () => loadTickets());

export type ListTicketTypesOutputType = Awaited<ReturnType<typeof listTicketTypes>>;
