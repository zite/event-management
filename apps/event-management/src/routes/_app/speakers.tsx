import { createFileRoute } from '@tanstack/react-router';
import { SpeakersPage } from '../../features/speakers/SpeakersPage';
import { speakersQuery } from '../../features/speakers/queries';

export const Route = createFileRoute('/_app/speakers')({
  loader: ({ context }) => context.queryClient.ensureQueryData(speakersQuery),
  component: SpeakersPage,
});
