import { createFileRoute } from '@tanstack/react-router';
import { ticketQuery } from '../../../features/ticket/queries';
import { z } from 'zod';
import { TicketPage } from '../../../features/ticket/TicketPage';
export const Route = createFileRoute('/_app/ticket/$code')({
  // An unknown code shows the page's own "not found", so a failed read doesn't throw here.
  loader: ({ context, params }) => context.queryClient.prefetchQuery(ticketQuery(params.code)),
  validateSearch: z.object({ new: z.coerce.string().optional() }),
  component: TicketPage,
});
