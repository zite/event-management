import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deletePromoCode,
  deleteTicketType,
  listPromoCodes,
  listTicketTypes,
  savePromoCode,
  saveTicketType,
  type ListPromoCodesOutputType,
  type ListTicketTypesOutputType,
  type SavePromoCodeInputType,
  type SaveTicketTypeInputType,
} from 'zitejs/api';
import { attendeeDependents, roots } from '../../lib/queryKeys';

export type Ticket = ListTicketTypesOutputType[number];
export type Promo = ListPromoCodesOutputType[number];

export const ticketKeys = {
  all: roots.tickets,
  list: () => [...roots.tickets, 'list'] as const,
  promos: () => [...roots.tickets, 'promos'] as const,
};

export function useTickets() {
  return useQuery({ queryKey: ticketKeys.list(), queryFn: () => listTicketTypes({}) });
}

export function usePromoCodes() {
  return useQuery({ queryKey: ticketKeys.promos(), queryFn: () => listPromoCodes({}) });
}

/**
 * Tickets feed the attendee filters, the overview and capacity everywhere.
 * Waits only for the ticket list, so a dialog closes onto fresh rows without
 * waiting on the other views.
 */
function useInvalidateTicketViews() {
  const qc = useQueryClient();
  return async () => {
    for (const queryKey of attendeeDependents) if (queryKey !== roots.tickets) void qc.invalidateQueries({ queryKey });
    await qc.invalidateQueries({ queryKey: roots.tickets });
  };
}

export function useSaveTicket() {
  const invalidate = useInvalidateTicketViews();
  return useMutation({ mutationFn: (input: SaveTicketTypeInputType) => saveTicketType(input), onSuccess: () => invalidate() });
}

export function useDeleteTicket() {
  const invalidate = useInvalidateTicketViews();
  return useMutation({ mutationFn: (id: string) => deleteTicketType({ id }), onSuccess: () => invalidate() });
}

/** Rewrites sortOrder for the new order, showing it at once and rolling back on error. */
export function useReorderTickets() {
  const qc = useQueryClient();
  const invalidate = useInvalidateTicketViews();
  return useMutation({
    mutationFn: async (ordered: Ticket[]) => {
      const changed = ordered.map((t, i) => ({ t, sortOrder: i + 1 })).filter(x => x.t.sortOrder !== x.sortOrder);
      await Promise.all(
        changed.map(({ t, sortOrder }) =>
          saveTicketType({
            id: t.id,
            name: t.name,
            description: t.description,
            price: t.price,
            quantity: t.quantity,
            salesStart: t.salesStart,
            salesEnd: t.salesEnd,
            visibility: t.visibility,
            sortOrder,
          }),
        ),
      );
    },
    onMutate: async ordered => {
      await qc.cancelQueries({ queryKey: ticketKeys.list() });
      const before = qc.getQueryData<Ticket[]>(ticketKeys.list());
      qc.setQueryData<Ticket[]>(ticketKeys.list(), ordered.map((t, i) => ({ ...t, sortOrder: i + 1 })));
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(ticketKeys.list(), ctx.before);
    },
    onSettled: () => {
      void invalidate();
    },
  });
}

export function useSavePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SavePromoCodeInputType) => savePromoCode(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ticketKeys.promos() });
    },
  });
}

/** The Active switch: flips at once, rolls back with a toast on error. */
export function useTogglePromo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: Promo) =>
      savePromoCode({
        id: p.id,
        code: p.code,
        discountPercent: p.discountPercent,
        maxUses: p.maxUses,
        ticketIds: p.tickets.map(t => t.id),
        active: p.active,
        notes: p.notes,
      }),
    onMutate: async next => {
      await qc.cancelQueries({ queryKey: ticketKeys.promos() });
      const before = qc.getQueryData<Promo[]>(ticketKeys.promos());
      qc.setQueryData<Promo[]>(ticketKeys.promos(), list => list?.map(p => (p.id === next.id ? next : p)));
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(ticketKeys.promos(), ctx.before);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ticketKeys.promos() });
    },
  });
}

export function useDeletePromo() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => deletePromoCode({ id }), onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ticketKeys.promos() });
    },
  });
}
