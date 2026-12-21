import { createFileRoute } from '@tanstack/react-router';
import { budgetQuery, tasksQuery } from '../../../features/planning/queries';

/** Tasks or budget; the planning page reads the tab from the address. */
export const Route = createFileRoute('/_app/planning/$tab')({
  loader: async ({ context, params }) => {
    if (params.tab === 'budget') await context.queryClient.ensureQueryData(budgetQuery);
    else await context.queryClient.ensureQueryData(tasksQuery);
  },
  component: () => null,
});
