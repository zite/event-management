/**
 * Root query keys, one per domain. Features build their keys under these
 * roots, so invalidating a root refreshes every view of that domain.
 */
export const roots = {
  stats: ['checkin-stats'],
  search: ['door-search'],
  walkInTickets: ['walk-in-tickets'],
} as const;

/** A check-in, undo or walk-in changes these views together. */
export const arrivalDependents = [roots.stats, roots.search, roots.walkInTickets] as const;
