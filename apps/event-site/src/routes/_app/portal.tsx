import { createFileRoute } from '@tanstack/react-router';
import { portalQuery } from '../../features/portal/queries';
import { z } from 'zod';
import { PortalPage } from '../../features/portal/PortalPage';
import { RequireAuth } from '../../features/portal/RequireAuth';

export const Route = createFileRoute('/_app/portal')({
  // Only for someone signed in; everyone else is sent to sign in by the page.
  loader: ({ context }) => (context.user ? context.queryClient.prefetchQuery(portalQuery(context.user.email)) : undefined),
  validateSearch: z.object({ tab: z.string().optional() }),
  component: () => (
    <RequireAuth>
      <PortalPage />
    </RequireAuth>
  ),
});
