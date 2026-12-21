import { createFileRoute } from '@tanstack/react-router';
import { AttendeesPage } from '../../features/attendees/AttendeesPage';
import { filtersFromQuery } from '../../features/attendees/filters';
import { attendeeListQuery } from '../../features/attendees/queries';
import { toQuery } from '../../lib/router';

export const Route = createFileRoute('/_app/attendees')({
  loaderDeps: ({ search }) => ({ query: toQuery(search as Record<string, unknown>).toString() }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureInfiniteQueryData(attendeeListQuery(filtersFromQuery(new URLSearchParams(deps.query)))),
  component: AttendeesPage,
});
