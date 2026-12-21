import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteRoom } from '../../functions/deleteRoom.functions';
import { deleteSession } from '../../functions/deleteSession.functions';
import { getAgenda, type GetAgendaOutputType } from '../../functions/getAgenda.functions';
import { saveRoom, type SaveRoomInputType } from '../../functions/saveRoom.functions';
import { saveSession, type SaveSessionInputType } from '../../functions/saveSession.functions';
import { roots } from '../../lib/queryKeys';

export type Agenda = GetAgendaOutputType;
export type Session = Agenda['sessions'][number];
export type Room = Agenda['rooms'][number];
export type SpeakerOption = Agenda['speakers'][number];

export const agendaKeys = { all: roots.agenda, board: [...roots.agenda, 'board'] as const };

export const agendaQuery = queryOptions({ queryKey: agendaKeys.board, queryFn: () => getAgenda({ data: {} }) });

export function useAgenda() {
  return useQuery(agendaQuery);
}

/** Sessions show up on speaker cards and the overview, so those refresh too. */
function useInvalidateAgenda() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: roots.agenda }),
      queryClient.invalidateQueries({ queryKey: roots.speakers }),
      queryClient.invalidateQueries({ queryKey: roots.overview }),
    ]);
}

export function useSaveSession() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (input: SaveSessionInputType) => saveSession({ data: input ?? {} }), onSuccess: invalidate });
}

export function useDeleteSession() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (id: string) => deleteSession({ data: { id } }), onSuccess: invalidate });
}

export function useSaveRoom() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (input: SaveRoomInputType) => saveRoom({ data: input ?? {} }), onSuccess: invalidate });
}

export function useDeleteRoom() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (id: string) => deleteRoom({ data: { id } }), onSuccess: invalidate });
}
