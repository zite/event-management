import { siteUrl } from '@project/shared/server/site';

/** The public Event Site's address, for "View site" links. */
export function useSiteUrl(): string {
  return siteUrl();
}
