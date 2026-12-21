import { queryOptions, useQuery } from '@tanstack/react-query';
import { getOverview, type GetOverviewOutputType } from '../../functions/getOverview.functions';
import { roots } from '../../lib/queryKeys';

export type Overview = GetOverviewOutputType;

export const overviewKeys = { all: roots.overview };

export const overviewQuery = queryOptions({ queryKey: overviewKeys.all, queryFn: () => getOverview({ data: {} }) as Promise<Overview> });

export function useOverview() {
  return useQuery(overviewQuery);
}
