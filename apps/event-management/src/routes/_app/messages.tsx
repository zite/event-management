import { createFileRoute } from '@tanstack/react-router';
import { MessagesPage } from '../../features/messages/MessagesPage';
import { messagesQuery } from '../../features/messages/queries';

export const Route = createFileRoute('/_app/messages')({
  loader: ({ context }) => context.queryClient.ensureQueryData(messagesQuery),
  component: MessagesPage,
});
