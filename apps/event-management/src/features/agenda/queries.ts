import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteRoom,
  deleteSession,
  getAgenda,
  saveRoom,
  saveSession,
  type GetAgendaOutputType,
  type SaveRoomInputType,
  type SaveSessionInputType,
} from 'zitejs/api';
import { roots } from '../../lib/queryKeys';

export type Agenda = GetAgendaOutputType;
export type Session = Agenda['sessions'][number];
export type Room = Agenda['rooms'][number];
export type SpeakerOption = Agenda['speakers'][number];

export const agendaKeys = { all: roots.agenda, board: [...roots.agenda, 'board'] as const };

export function useAgenda() {
  return useQuery({ queryKey: agendaKeys.board, queryFn: () => getAgenda({}) });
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
  return useMutation({ mutationFn: (input: SaveSessionInputType) => saveSession(input), onSuccess: invalidate });
}

export function useDeleteSession() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (id: string) => deleteSession({ id }), onSuccess: invalidate });
}

export function useSaveRoom() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (input: SaveRoomInputType) => saveRoom(input), onSuccess: invalidate });
}

export function useDeleteRoom() {
  const invalidate = useInvalidateAgenda();
  return useMutation({ mutationFn: (id: string) => deleteRoom({ id }), onSuccess: invalidate });
}
