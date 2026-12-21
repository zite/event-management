import { useMemo } from 'react';
import type { Route } from '../../lib/router';
import type { AttendeeFilters } from './queries';

export const STATUSES = ['Confirmed', 'Waitlisted', 'Cancelled'] as const;
export const PAYMENTS = ['Paid', 'Unpaid', 'Free', 'Refunded'] as const;

type Status = (typeof STATUSES)[number];
type Payment = (typeof PAYMENTS)[number];

const oneOf = <T extends string>(list: readonly T[], v: string | null): T | undefined =>
  v && (list as readonly string[]).includes(v) ? (v as T) : undefined;

/** Filters live in the query string so Overview can link straight to "/attendees?status=Waitlisted". */
export function filtersFromQuery(query: URLSearchParams): AttendeeFilters {
  const checkin = query.get('checkin');
  const sort = oneOf(['name', 'registered'] as const, query.get('sort'));
  const filters: AttendeeFilters = {
    status: oneOf<Status>(STATUSES, query.get('status')),
    payment: oneOf<Payment>(PAYMENTS, query.get('payment')),
    ticketId: query.get('ticket') || undefined,
    checkedIn: checkin === 'yes' || checkin === 'no' ? checkin : undefined,
    q: query.get('q')?.trim() || undefined,
    sort,
    dir: sort ? oneOf(['asc', 'desc'] as const, query.get('dir')) : undefined,
  };
  // Undefined keys would make otherwise-equal filters look different to the query cache.
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined)) as AttendeeFilters;
}

/** Filters live in the address so Overview can link straight to "/attendees?status=Waitlisted". */
export function useFiltersFromRoute(route: Route): AttendeeFilters {
  const qs = route.query.toString();
  return useMemo(() => filtersFromQuery(new URLSearchParams(qs)), [qs]);
}

export function hasNarrowingFilters(f: AttendeeFilters) {
  return !!(f.status || f.payment || f.ticketId || f.checkedIn || f.q);
}

/** The query keys that hold filters, cleared together by "Clear filters". */
export const FILTER_PARAMS = { status: null, payment: null, ticket: null, checkin: null, q: null } as const;
