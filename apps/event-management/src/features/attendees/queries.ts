import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import {
  createAttendee,
  getAttendee,
  listAttendees,
  resendAttendeeEmail,
  setAttendeePayment,
  setAttendeeStatus,
  updateAttendee,
  type CreateAttendeeInputType,
  type ListAttendeesInputType,
  type ListAttendeesOutputType,
  type SetAttendeePaymentInputType,
  type SetAttendeeStatusInputType,
  type UpdateAttendeeInputType,
} from 'zitejs/api';
import { attendeeDependents, roots } from '../../lib/queryKeys';
import { apiError } from './apiError';

export type AttendeeRow = ListAttendeesOutputType['rows'][number];
export type AttendeeList = ListAttendeesOutputType;
export type TicketOption = ListAttendeesOutputType['tickets'][number];
export type AttendeeFilters = Omit<ListAttendeesInputType, 'offset' | 'limit'>;

export const PAGE_SIZE = 50;

export const attendeeKeys = {
  all: roots.attendees,
  lists: () => [...roots.attendees, 'list'] as const,
  list: (filters: AttendeeFilters) => [...roots.attendees, 'list', filters] as const,
  detail: (id: string) => [...roots.attendees, 'detail', id] as const,
};

export function useAttendeeList(filters: AttendeeFilters) {
  return useInfiniteQuery({
    queryKey: attendeeKeys.list(filters),
    queryFn: ({ pageParam }) => listAttendees({ ...filters, offset: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.rows.length, 0);
      return loaded < last.total && last.rows.length > 0 ? loaded : undefined;
    },
    placeholderData: keepPreviousData,
  });
}

/** Finds an attendee already loaded by any list, so the sheet opens with content. */
function fromLists(qc: QueryClient, id: string): AttendeeRow | undefined {
  for (const [, data] of qc.getQueriesData<InfiniteData<AttendeeList>>({ queryKey: attendeeKeys.lists() })) {
    for (const page of data?.pages ?? []) {
      const hit = page.rows.find(r => r.id === id);
      if (hit) return hit;
    }
  }
  return undefined;
}

export function useAttendee(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: attendeeKeys.detail(id ?? ''),
    queryFn: () => getAttendee({ id: id! }),
    enabled: !!id,
    placeholderData: () => (id ? fromLists(qc, id) : undefined),
    retry: (count, error) => count < 2 && apiError(error).code !== 'NOT_FOUND',
  });
}

/** Writes a changed attendee into the detail cache and every loaded list page. */
export function patchAttendee(qc: QueryClient, next: AttendeeRow) {
  qc.setQueryData(attendeeKeys.detail(next.id), next);
  qc.setQueriesData<InfiniteData<AttendeeList>>({ queryKey: attendeeKeys.lists() }, data =>
    data ? { ...data, pages: data.pages.map(p => ({ ...p, rows: p.rows.map(r => (r.id === next.id ? next : r)) })) } : data,
  );
}

/**
 * Refreshes every view that counts attendees. Deliberately not awaited: a
 * mutation's own callbacks (toast, pending state) shouldn't wait on the
 * Overview or Sponsors refetching.
 */
function useInvalidateDependents() {
  const qc = useQueryClient();
  return () => {
    for (const queryKey of attendeeDependents) void qc.invalidateQueries({ queryKey });
  };
}

export function useCreateAttendee() {
  const invalidate = useInvalidateDependents();
  return useMutation({
    mutationFn: (input: CreateAttendeeInputType) => createAttendee(input),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateAttendee() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDependents();
  return useMutation({
    mutationFn: (input: UpdateAttendeeInputType) => updateAttendee(input),
    onSuccess: row => {
      patchAttendee(qc, row);
      invalidate();
    },
  });
}

export function useSetAttendeeStatus() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDependents();
  return useMutation({
    mutationFn: (input: SetAttendeeStatusInputType) => setAttendeeStatus(input),
    // Check-in is a high-frequency toggle: show it at once, roll back on error.
    onMutate: async input => {
      if (input.action !== 'checkIn' && input.action !== 'undoCheckIn') return undefined;
      await qc.cancelQueries({ queryKey: attendeeKeys.detail(input.id) });
      const before = qc.getQueryData<AttendeeRow>(attendeeKeys.detail(input.id)) ?? fromLists(qc, input.id);
      if (before) {
        patchAttendee(qc, {
          ...before,
          checkedInAt: input.action === 'checkIn' ? new Date().toISOString() : null,
          checkedInBy: input.action === 'checkIn' ? 'You' : '',
        });
      }
      return { before };
    },
    onError: (_e, _input, ctx) => {
      if (ctx?.before) patchAttendee(qc, ctx.before);
    },
    onSuccess: res => {
      patchAttendee(qc, res.attendee);
      if (res.promoted) patchAttendee(qc, res.promoted);
    },
    onSettled: () => invalidate(),
  });
}

export function useSetAttendeePayment() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDependents();
  return useMutation({
    mutationFn: (input: SetAttendeePaymentInputType) => setAttendeePayment(input),
    onSuccess: row => {
      patchAttendee(qc, row);
      invalidate();
    },
  });
}

export function useResendAttendeeEmail() {
  return useMutation({ mutationFn: (id: string) => resendAttendeeEmail({ id }) });
}

/** Every row matching the filters, a page at a time, for the CSV export. */
export async function fetchAllAttendees(filters: AttendeeFilters): Promise<AttendeeRow[]> {
  const rows: AttendeeRow[] = [];
  for (let offset = 0; offset < 20_000; ) {
    const page = await listAttendees({ ...filters, offset, limit: 500 });
    rows.push(...page.rows);
    offset += page.rows.length;
    if (page.rows.length === 0 || offset >= page.total) break;
  }
  return rows;
}
