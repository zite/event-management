import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelTicket } from '../../functions/cancelTicket.functions';
import { getTicket, type GetTicketOutputType } from '../../functions/getTicket.functions';
import { submitFeedback, type SubmitFeedbackInputType } from '../../functions/submitFeedback.functions';
import { apiError } from '../../lib/errors';
import { registrationDependents, roots } from '../../lib/queryKeys';

export type TicketView = GetTicketOutputType;

export const ticketKeys = {
  all: roots.ticket,
  detail: (code: string) => [...roots.ticket, code.toUpperCase()] as const,
};

export const ticketQuery = (code: string) => queryOptions({ queryKey: ticketKeys.detail(code), queryFn: () => getTicket({ data: { code } }) });

export function useTicket(code: string) {
  return useQuery({
    ...ticketQuery(code),
    // An unknown code won't become known by asking again.
    retry: (count, err) => apiError(err).code !== 'NOT_FOUND' && count < 2,
  });
}

export function useCancelTicket(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelTicket({ data: { code } }),
    onSuccess: () => registrationDependents.forEach(queryKey => queryClient.invalidateQueries({ queryKey })),
  });
}

export function useSubmitFeedback(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SubmitFeedbackInputType, 'code'>) => submitFeedback({ data: { ...input, code } }),
    onSuccess: () => {
      queryClient.setQueryData<TicketView>(ticketKeys.detail(code), old => (old ? { ...old, feedbackSubmitted: true } : old));
    },
  });
}
