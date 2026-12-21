import { createFileRoute } from '@tanstack/react-router';
import { sponsorshipQuery } from '../../features/sponsor/queries';
import { SponsorPage } from '../../features/sponsor/SponsorPage';
export const Route = createFileRoute('/_app/sponsor')({
  loader: ({ context }) => context.queryClient.ensureQueryData(sponsorshipQuery),
  component: SponsorPage,
});
