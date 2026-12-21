import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addSponsorStaff, type AddSponsorStaffInputType } from '../../functions/addSponsorStaff.functions';
import { getPortal, type GetPortalOutputType } from '../../functions/getPortal.functions';
import { removeSponsorStaff, type RemoveSponsorStaffInputType } from '../../functions/removeSponsorStaff.functions';
import { saveSpeakerProfile, type SaveSpeakerProfileInputType } from '../../functions/saveSpeakerProfile.functions';
import { saveSponsorProfile, type SaveSponsorProfileInputType } from '../../functions/saveSponsorProfile.functions';
import { roots } from '../../lib/queryKeys';

export type Portal = GetPortalOutputType;
export type PortalSpeaker = NonNullable<Portal['speaker']>;
export type PortalSponsor = Portal['sponsors'][number];

export const portalKeys = { all: roots.portal, me: (email: string) => [...roots.portal, email] as const };

export const portalQuery = (email: string) => queryOptions({ queryKey: portalKeys.me(email), queryFn: () => getPortal({ data: {} }) });

export function usePortal(email: string) {
  return useQuery(portalQuery(email));
}

/** Profile changes show on the public pages too, so both refresh. */
function useInvalidate() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: roots.portal });
    queryClient.invalidateQueries({ queryKey: roots.site });
  };
}

export function useSaveSpeakerProfile() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: SaveSpeakerProfileInputType) => saveSpeakerProfile({ data: input ?? {} }), onSuccess: invalidate });
}

export function useSaveSponsorProfile() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: SaveSponsorProfileInputType) => saveSponsorProfile({ data: input ?? {} }), onSuccess: invalidate });
}

export function useAddSponsorStaff() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: AddSponsorStaffInputType) => addSponsorStaff({ data: input ?? {} }), onSuccess: invalidate });
}

export function useRemoveSponsorStaff() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: RemoveSponsorStaffInputType) => removeSponsorStaff({ data: input ?? {} }), onSuccess: invalidate });
}
