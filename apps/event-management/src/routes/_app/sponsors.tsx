import { createFileRoute } from '@tanstack/react-router';
import { SponsorsPage } from '../../features/sponsors/SponsorsPage';
import { sponsorsQuery } from '../../features/sponsors/queries';

export const Route = createFileRoute('/_app/sponsors')({
  loader: ({ context }) => context.queryClient.ensureQueryData(sponsorsQuery),
  component: SponsorsPage,
});
