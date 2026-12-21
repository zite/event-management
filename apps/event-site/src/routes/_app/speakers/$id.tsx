import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../../features/site/queries';
import { SpeakerPage } from '../../../features/speakers/SpeakerPage';
export const Route = createFileRoute('/_app/speakers/$id')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: SpeakerPage,
});
