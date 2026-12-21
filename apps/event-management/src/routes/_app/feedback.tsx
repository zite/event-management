import { createFileRoute } from '@tanstack/react-router';
import { FeedbackPage } from '../../features/feedback/FeedbackPage';
import { feedbackQuery } from '../../features/feedback/queries';

export const Route = createFileRoute('/_app/feedback')({
  loader: ({ context }) => context.queryClient.ensureQueryData(feedbackQuery),
  component: FeedbackPage,
});
