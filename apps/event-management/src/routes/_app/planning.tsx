import { createFileRoute } from '@tanstack/react-router';
import { PlanningPage } from '../../features/planning/PlanningPage';
import { budgetQuery, tasksQuery, teamQuery } from '../../features/planning/queries';

export const Route = createFileRoute('/_app/planning')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(teamQuery);
    void context.queryClient.prefetchQuery(tasksQuery);
    void context.queryClient.prefetchQuery(budgetQuery);
  },
  component: PlanningPage,
});
