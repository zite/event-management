import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { addSponsorStaff, type AddSponsorStaffInputType } from '../../functions/addSponsorStaff.functions';
import { deleteSponsor } from '../../functions/deleteSponsor.functions';
import { inviteSponsor } from '../../functions/inviteSponsor.functions';
import { listSponsors, type ListSponsorsOutputType } from '../../functions/listSponsors.functions';
import { saveSponsor, type SaveSponsorInputType } from '../../functions/saveSponsor.functions';
import { setSponsorStatus } from '../../functions/setSponsorStatus.functions';
import { attendeeDependents, roots } from '../../lib/queryKeys';
import { errorText } from '@project/shared/errors';

export type SponsorBoard = ListSponsorsOutputType;
export type Sponsor = SponsorBoard['sponsors'][number];
export type SponsorStatus = Sponsor['status'];
export type SponsorPackage = SponsorBoard['packages'][number];

export const STATUSES: SponsorStatus[] = ['Prospect', 'Committed', 'Paid'];
export const TIERS = ['Platinum', 'Gold', 'Silver', 'Community'] as const;

export const sponsorKeys = { all: roots.sponsors, board: [...roots.sponsors, 'board'] as const };

export const sponsorsQuery = queryOptions({ queryKey: sponsorKeys.board, queryFn: () => listSponsors({ data: {} }) });

export function useSponsors() {
  return useQuery(sponsorsQuery);
}

/** Package spots held, recomputed locally so the meters move with the card. */
function withPackages(board: SponsorBoard, sponsors: Sponsor[]): SponsorBoard {
  return {
    ...board,
    sponsors,
    packages: board.packages.map(p => {
      const taken = sponsors.filter(s => s.tier === p.tier && s.status !== 'Prospect').length;
      return { ...p, taken, left: Math.max(0, p.spots - taken) };
    }),
  };
}

function useInvalidateSponsors() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: roots.sponsors }), qc.invalidateQueries({ queryKey: roots.overview })]);
}

export function useMoveSponsor() {
  const qc = useQueryClient();
  const invalidate = useInvalidateSponsors();
  return useMutation({
    mutationFn: (v: { id: string; status: SponsorStatus }) => setSponsorStatus({ data: v ?? {} }),
    onMutate: async v => {
      await qc.cancelQueries({ queryKey: sponsorKeys.board });
      const before = qc.getQueryData<SponsorBoard>(sponsorKeys.board);
      if (before) {
        qc.setQueryData<SponsorBoard>(
          sponsorKeys.board,
          withPackages(
            before,
            before.sponsors.map(s => (s.id === v.id ? { ...s, status: v.status } : s)),
          ),
        );
      }
      return { before };
    },
    onError: (e, v, ctx) => {
      if (ctx?.before) qc.setQueryData(sponsorKeys.board, ctx.before);
      const name = ctx?.before?.sponsors.find(s => s.id === v.id)?.companyName ?? 'The sponsor';
      toast.error(`${name} didn’t move. ${errorText(e)}`);
    },
    onSuccess: (r, v) => {
      if (!r.warning) return;
      const name = qc.getQueryData<SponsorBoard>(sponsorKeys.board)?.sponsors.find(s => s.id === v.id)?.companyName;
      toast.warning(r.warning, { description: name ? `${name} moved to ${v.status} anyway.` : undefined });
    },
    onSettled: invalidate,
  });
}

export function useSaveSponsor() {
  const invalidate = useInvalidateSponsors();
  return useMutation({ mutationFn: (input: SaveSponsorInputType) => saveSponsor({ data: input ?? {} }), onSuccess: invalidate });
}

export function useDeleteSponsor() {
  const invalidate = useInvalidateSponsors();
  return useMutation({ mutationFn: (id: string) => deleteSponsor({ data: { id } }), onSuccess: invalidate });
}

export function useInviteSponsor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inviteSponsor({ data: { id } }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: roots.sponsors }), qc.invalidateQueries({ queryKey: roots.messages })]),
  });
}

export function useAddSponsorStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddSponsorStaffInputType) => addSponsorStaff({ data: input ?? {} }),
    onSuccess: () => Promise.all(attendeeDependents.map(key => qc.invalidateQueries({ queryKey: key }))),
  });
}
