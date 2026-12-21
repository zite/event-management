import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../features/site/queries';
import { z } from 'zod';
import { AgendaPage } from '../../features/agenda/AgendaPage';
export const Route = createFileRoute('/_app/agenda')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  validateSearch: z.object({
    day: z.string().optional(),
    session: z.string().optional(),
    track: z.union([z.string(), z.array(z.string())]).optional(),
  }),
  component: AgendaPage,
});
