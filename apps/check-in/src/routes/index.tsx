import { createFileRoute } from '@tanstack/react-router';
import App from '../App';
import { searchQuery, statsQuery } from '../features/door/queries';

export const Route = createFileRoute('/')({
  ssr: 'data-only',
  // The arrivals count and the opening suggestions come with the page, fetched side by side.
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(statsQuery), context.queryClient.ensureQueryData(searchQuery(''))]),
  component: App,
});
