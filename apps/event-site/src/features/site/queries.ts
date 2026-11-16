import { useQuery } from '@tanstack/react-query';
import { getSite, type GetSiteOutputType } from 'zitejs/api';
import { roots } from '../../lib/queryKeys';

export type Site = GetSiteOutputType;
export type SiteTicket = Site['tickets'][number];
export type SiteSession = Site['sessions'][number];
export type SiteSpeaker = Site['speakers'][number];
export type SiteSponsor = Site['sponsors'][number];

export const siteKeys = { all: roots.site };

/** One read for the public pages: they share it, so moving between them is instant. */
export function useSite() {
  return useQuery({ queryKey: siteKeys.all, queryFn: () => getSite({}), staleTime: 60_000 });
}
