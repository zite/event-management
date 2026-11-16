import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelTicket, getTicket, submitFeedback, type GetTicketOutputType, type SubmitFeedbackInputType } from 'zitejs/api';
import { apiError } from '../../lib/errors';
import { registrationDependents, roots } from '../../lib/queryKeys';

export type TicketView = GetTicketOutputType;

export const ticketKeys = {
  all: roots.ticket,
  detail: (code: string) => [...roots.ticket, code.toUpperCase()] as const,
};

export function useTicket(code: string) {
  return useQuery({
    queryKey: ticketKeys.detail(code),
    queryFn: () => getTicket({ code }),
    // An unknown code won't become known by asking again.
    retry: (count, err) => apiError(err).code !== 'NOT_FOUND' && count < 2,
  });
}

export function useCancelTicket(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelTicket({ code }),
    onSuccess: () => registrationDependents.forEach(queryKey => queryClient.invalidateQueries({ queryKey })),
  });
}

export function useSubmitFeedback(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SubmitFeedbackInputType, 'code'>) => submitFeedback({ ...input, code }),
    onSuccess: () => {
      queryClient.setQueryData<TicketView>(ticketKeys.detail(code), old => (old ? { ...old, feedbackSubmitted: true } : old));
    },
  });
}
