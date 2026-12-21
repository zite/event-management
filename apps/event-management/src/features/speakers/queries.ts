import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteSpeaker } from '../../functions/deleteSpeaker.functions';
import { inviteSpeaker } from '../../functions/inviteSpeaker.functions';
import { listSpeakers, type ListSpeakersOutputType } from '../../functions/listSpeakers.functions';
import { saveSpeaker, type SaveSpeakerInputType } from '../../functions/saveSpeaker.functions';
import { attendeeDependents, roots } from '../../lib/queryKeys';

export type Speaker = ListSpeakersOutputType[number];

export const speakerKeys = { all: roots.speakers, list: [...roots.speakers, 'list'] as const };

export const speakersQuery = queryOptions({ queryKey: speakerKeys.list, queryFn: () => listSpeakers({ data: {} }) });

export function useSpeakers() {
  return useQuery(speakersQuery);
}

export function useSaveSpeaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveSpeakerInputType) => saveSpeaker({ data: input ?? {} }),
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
    mutationFn: (id: string) => deleteSpeaker({ data: { id } }),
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
    mutationFn: (id: string) => inviteSpeaker({ data: { id } }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: roots.speakers }), qc.invalidateQueries({ queryKey: roots.messages })]),
  });
}
