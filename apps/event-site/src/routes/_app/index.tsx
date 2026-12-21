import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../features/site/queries';
import { HomePage } from '../../features/home/HomePage';
export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: HomePage,
});
