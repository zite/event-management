import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteSpeaker, inviteSpeaker, listSpeakers, saveSpeaker, type ListSpeakersOutputType, type SaveSpeakerInputType } from 'zitejs/api';
import { attendeeDependents, roots } from '../../lib/queryKeys';

export type Speaker = ListSpeakersOutputType[number];

export const speakerKeys = { all: roots.speakers, list: [...roots.speakers, 'list'] as const };

export function useSpeakers() {
  return useQuery({ queryKey: speakerKeys.list, queryFn: () => listSpeakers({}) });
}

export function useSaveSpeaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveSpeakerInputType) => saveSpeaker(input),
    onSuccess: r =>
      Promise.all([
        qc.invalidateQueries({ queryKey: roots.speakers }),
        qc.invalidateQueries({ queryKey: roots.agenda }),
        qc.invalidateQueries({ queryKey: roots.overview }),
        ...(r.passIssued ? attendeeDependents.map(key => qc.invalidateQueries({ queryKey: key })) : []),
      ]),
  });
}

export function useDeleteSpeaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSpeaker({ id }),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: roots.speakers }),
        qc.invalidateQueries({ queryKey: roots.agenda }),
        qc.invalidateQueries({ queryKey: roots.overview }),
      ]),
  });
}

export function useInviteSpeaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inviteSpeaker({ id }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: roots.speakers }), qc.invalidateQueries({ queryKey: roots.messages })]),
  });
}
