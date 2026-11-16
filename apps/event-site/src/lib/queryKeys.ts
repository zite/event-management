/**
 * Root query keys, one per domain. Features build their keys under a root so
 * invalidating the root refreshes every view of that domain.
 */
export const roots = {
  site: ['site'],
  sponsorship: ['sponsorship'],
  ticket: ['ticket'],
  portal: ['portal'],
} as const;

/** Registering or cancelling changes what these views show. */
export const registrationDependents = [roots.site, roots.ticket, roots.portal] as const;
