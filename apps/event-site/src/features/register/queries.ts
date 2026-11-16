import { useMutation, useQueryClient } from '@tanstack/react-query';
import { checkPromoCode, register, type CheckPromoCodeInputType, type RegisterInputType } from 'zitejs/api';
import { registrationDependents } from '../../lib/queryKeys';

export function useCheckPromo() {
  return useMutation({ mutationFn: (input: CheckPromoCodeInputType) => checkPromoCode(input) });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInputType) => register(input),
    onSuccess: () => registrationDependents.forEach(queryKey => queryClient.invalidateQueries({ queryKey })),
  });
}
