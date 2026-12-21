import { useMutation, useQueryClient } from '@tanstack/react-query';
import { checkPromoCode, type CheckPromoCodeInputType } from '../../functions/checkPromoCode.functions';
import { register, type RegisterInputType } from '../../functions/register.functions';
import { registrationDependents } from '../../lib/queryKeys';

export function useCheckPromo() {
  return useMutation({ mutationFn: (input: CheckPromoCodeInputType) => checkPromoCode({ data: input ?? {} }) });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInputType) => register({ data: input ?? {} }),
    onSuccess: () => registrationDependents.forEach(queryKey => queryClient.invalidateQueries({ queryKey })),
  });
}
