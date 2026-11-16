import { useQuery } from '@tanstack/react-query';
import { getOverview, type GetOverviewOutputType } from 'zitejs/api';
import { roots } from '../../lib/queryKeys';

export type Overview = GetOverviewOutputType;

export const overviewKeys = { all: roots.overview };

export function useOverview() {
  return useQuery({ queryKey: overviewKeys.all, queryFn: () => getOverview({}) });
}
