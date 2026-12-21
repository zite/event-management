import { createFileRoute } from '@tanstack/react-router';
import { attendeeQuery } from '../../../features/attendees/queries';

/** The attendee opens in a sheet over the list; their details stream into it. */
export const Route = createFileRoute('/_app/attendees/$id')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(attendeeQuery(params.id));
  },
  component: () => null,
});
