import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../../features/site/queries';
import { SpeakersPage } from '../../../features/speakers/SpeakersPage';
export const Route = createFileRoute('/_app/speakers/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: SpeakersPage,
});
