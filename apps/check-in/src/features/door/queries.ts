import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { addWalkIn, type AddWalkInInputType } from '../../functions/addWalkIn.functions';
import { checkIn } from '../../functions/checkIn.functions';
import { findAttendees, type FindAttendeesOutputType } from '../../functions/findAttendees.functions';
import { getCheckinStats, type GetCheckinStatsOutputType } from '../../functions/getCheckinStats.functions';
import { listWalkInTickets } from '../../functions/listWalkInTickets.functions';
import { undoCheckIn } from '../../functions/undoCheckIn.functions';
import { arrivalDependents, roots } from '../../lib/queryKeys';
import { tracked } from '../../lib/network';

export type Attendee = FindAttendeesOutputType['results'][number];
export type CheckinStats = GetCheckinStatsOutputType;
export type DoorSearch = FindAttendeesOutputType;

export const doorKeys = {
  stats: roots.stats,
  search: (q: string) => [...roots.search, q] as const,
  walkInTickets: roots.walkInTickets,
};

export const statsQuery = queryOptions({
  queryKey: doorKeys.stats,
  queryFn: () => tracked(() => getCheckinStats({ data: {} })),
});

export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: doorKeys.search(q),
    queryFn: () => tracked(() => findAttendees({ data: { q } })),
    staleTime: 10_000,
  });

export function useCheckinStats() {
  return useQuery({ ...statsQuery, refetchInterval: 15_000 });
}

export function useDoorSearch(q: string) {
  return useQuery({
    ...searchQuery(q),
    // Keep the last matches on screen while the next search loads, but never
    // show matches in place of the suggestions (or suggestions as matches).
    placeholderData: (prev, prevQuery) => (q !== '' && prevQuery && prevQuery.queryKey[1] !== '' ? prev : undefined),
  });
}

export function useWalkInTickets(enabled: boolean) {
  return useQuery({
    queryKey: doorKeys.walkInTickets,
    queryFn: () => tracked(() => listWalkInTickets({ data: {} })),
    enabled,
    staleTime: 30_000,
  });
}

function refreshArrivals(qc: QueryClient) {
  arrivalDependents.forEach(key => qc.invalidateQueries({ queryKey: key }));
}

type Snapshot = { stats: CheckinStats | undefined; searches: [readonly unknown[], DoorSearch | undefined][] };

async function snapshot(qc: QueryClient): Promise<Snapshot> {
  await Promise.all([qc.cancelQueries({ queryKey: roots.stats }), qc.cancelQueries({ queryKey: roots.search })]);
  return {
    stats: qc.getQueryData<CheckinStats>(roots.stats),
    searches: qc.getQueriesData<DoorSearch>({ queryKey: roots.search }),
  };
}

function restore(qc: QueryClient, snap: Snapshot | undefined) {
  if (!snap) return;
  qc.setQueryData(roots.stats, snap.stats);
  snap.searches.forEach(([key, data]) => qc.setQueryData(key, data));
}

/** Rewrites one attendee everywhere the search caches show them. */
function patchSearches(qc: QueryClient, id: string, patch: Partial<Attendee>) {
  qc.setQueriesData<DoorSearch>({ queryKey: roots.search }, old => {
    if (!old) return old;
    const fix = (list: Attendee[]) => list.map(a => (a.id === id ? { ...a, ...patch } : a));
    return { ...old, results: fix(old.results), recent: fix(old.recent), arriving: fix(old.arriving) };
  });
}

function bumpStats(qc: QueryClient, a: Attendee, direction: 1 | -1) {
  qc.setQueryData<CheckinStats>(roots.stats, old => {
    if (!old) return old;
    return {
      ...old,
      checkedIn: Math.max(0, old.checkedIn + direction),
      perTicket: old.perTicket.map(t => (t.id === a.ticketId ? { ...t, checkedIn: Math.max(0, t.checkedIn + direction) } : t)),
      recent:
        direction === 1
          ? [
              { id: a.id, fullName: a.fullName, ticketName: a.ticketName, checkedInAt: a.checkedInAt, checkedInBy: a.checkedInBy },
              ...old.recent.filter(r => r.id !== a.id),
            ].slice(0, 10)
          : old.recent.filter(r => r.id !== a.id),
    };
  });
}

/**
 * Checks someone in optimistically: the counter, arrivals list and search rows
 * change at once, and roll back if the server refuses. Pass the attendee as
 * they should look once checked in (time and staff name filled in).
 */
export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (admitted: Attendee) => tracked(() => checkIn({ data: { id: admitted.id } })),
    onMutate: async admitted => {
      const snap = await snapshot(qc);
      patchSearches(qc, admitted.id, { checkedInAt: admitted.checkedInAt, checkedInBy: admitted.checkedInBy });
      bumpStats(qc, admitted, 1);
      return snap;
    },
    onSuccess: saved => patchSearches(qc, saved.id, { checkedInAt: saved.checkedInAt, checkedInBy: saved.checkedInBy }),
    onError: (_e, _a, snap) => restore(qc, snap),
    onSettled: () => refreshArrivals(qc),
  });
}

export function useUndoCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (a: Attendee) => tracked(() => undoCheckIn({ data: { id: a.id } })),
    onMutate: async a => {
      const snap = await snapshot(qc);
      patchSearches(qc, a.id, { checkedInAt: null, checkedInBy: '' });
      bumpStats(qc, a, -1);
      return snap;
    },
    onError: (_e, _a, snap) => restore(qc, snap),
    onSettled: () => refreshArrivals(qc),
  });
}

export function useAddWalkIn() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (input: AddWalkInInputType) => tracked(() => addWalkIn({ data: input ?? {} })),
    onSuccess: () => refreshArrivals(qc),
  });
}
