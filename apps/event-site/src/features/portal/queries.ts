import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addSponsorStaff,
  getPortal,
  removeSponsorStaff,
  saveSpeakerProfile,
  saveSponsorProfile,
  type AddSponsorStaffInputType,
  type GetPortalOutputType,
  type RemoveSponsorStaffInputType,
  type SaveSpeakerProfileInputType,
  type SaveSponsorProfileInputType,
} from 'zitejs/api';
import { roots } from '../../lib/queryKeys';

export type Portal = GetPortalOutputType;
export type PortalSpeaker = NonNullable<Portal['speaker']>;
export type PortalSponsor = Portal['sponsors'][number];

export const portalKeys = { all: roots.portal, me: (email: string) => [...roots.portal, email] as const };

export function usePortal(email: string) {
  return useQuery({ queryKey: portalKeys.me(email), queryFn: () => getPortal({}) });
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
  return useMutation({ mutationFn: (input: SaveSpeakerProfileInputType) => saveSpeakerProfile(input), onSuccess: invalidate });
}

export function useSaveSponsorProfile() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: SaveSponsorProfileInputType) => saveSponsorProfile(input), onSuccess: invalidate });
}

export function useAddSponsorStaff() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: AddSponsorStaffInputType) => addSponsorStaff(input), onSuccess: invalidate });
}

export function useRemoveSponsorStaff() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: RemoveSponsorStaffInputType) => removeSponsorStaff(input), onSuccess: invalidate });
}
