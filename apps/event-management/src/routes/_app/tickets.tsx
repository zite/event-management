import { createFileRoute } from '@tanstack/react-router';
import { TicketsPage } from '../../features/tickets/TicketsPage';
import { promoCodesQuery, ticketsQuery } from '../../features/tickets/queries';

export const Route = createFileRoute('/_app/tickets')({
  loader: async ({ context }) => {
    // Promo codes sit below the tickets and fill in when they arrive.
    void context.queryClient.prefetchQuery(promoCodesQuery);
    await context.queryClient.ensureQueryData(ticketsQuery);
  },
  component: TicketsPage,
});
