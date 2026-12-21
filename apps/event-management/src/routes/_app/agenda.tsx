import { createFileRoute } from '@tanstack/react-router';
import { AgendaPage } from '../../features/agenda/AgendaPage';
import { agendaQuery } from '../../features/agenda/queries';

export const Route = createFileRoute('/_app/agenda')({
  loader: ({ context }) => context.queryClient.ensureQueryData(agendaQuery),
  component: AgendaPage,
});
