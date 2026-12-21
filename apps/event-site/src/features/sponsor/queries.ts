import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSponsorship, type GetSponsorshipOutputType } from '../../functions/getSponsorship.functions';
import { submitSponsorInquiry, type SubmitSponsorInquiryInputType } from '../../functions/submitSponsorInquiry.functions';
import type { Tone } from '@project/shared/ui';
import { roots } from '../../lib/queryKeys';

export type Sponsorship = GetSponsorshipOutputType;
export type SponsorPackageView = Sponsorship['packages'][number];

export const sponsorshipKeys = { all: roots.sponsorship };

export const sponsorshipQuery = queryOptions({ queryKey: sponsorshipKeys.all, queryFn: () => getSponsorship({ data: {} }), staleTime: 60_000 });

export function useSponsorship() {
  return useQuery(sponsorshipQuery);
}

export function useSubmitInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitSponsorInquiryInputType) => submitSponsorInquiry({ data: input ?? {} }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roots.sponsorship }),
  });
}

/** "1 spot left", "Sold out", with the plain count underneath. */
export function availability(p: SponsorPackageView): { label: string; tone: Tone; detail: string } {
  const detail = `${p.taken} of ${p.spots} taken`;
  if (p.left <= 0) return { label: 'Sold out', tone: 'danger', detail };
  if (p.left === 1) return { label: '1 spot left', tone: 'warning', detail };
  return { label: `${p.left} spots left`, tone: 'neutral', detail };
}
