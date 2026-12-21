import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../features/site/queries';
import { SponsorsPage } from '../../features/sponsors/SponsorsPage';
export const Route = createFileRoute('/_app/sponsors')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: SponsorsPage,
});
