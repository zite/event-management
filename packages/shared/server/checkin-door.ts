import type { AttendeeRow } from './readers';

/**
 * Rules the door shares between the Check-in app's endpoints and its screens.
 * The browser bundles this file too, so it must stay free of server imports
 * (type-only imports are fine).
 */

export type DoorOutcome = 'ok' | 'already' | 'waitlisted' | 'cancelled' | 'notFound';

/** What a scan of this attendee means at the door. */
export function doorOutcome(a: Pick<AttendeeRow, 'status' | 'checkedInAt'> | null | undefined): DoorOutcome {
  if (!a) return 'notFound';
  if (a.status === 'Cancelled') return 'cancelled';
  if (a.status === 'Waitlisted') return 'waitlisted';
  return a.checkedInAt ? 'already' : 'ok';
}

/** Why someone can't go in yet, and what the door should do about it. */
export function entryRefusal(a: Pick<AttendeeRow, 'status' | 'ticketName'>): { reason: string; guidance: string } | null {
  if (a.status === 'Waitlisted') {
    return {
      reason: `On the waitlist for ${a.ticketName ?? 'their ticket'}`,
      guidance: 'Send them to the registration desk. If a seat is free, staff there can confirm them.',
    };
  }
  if (a.status === 'Cancelled') {
    return {
      reason: a.ticketName ? `Their ${a.ticketName} registration was cancelled` : 'Their registration was cancelled',
      guidance: 'Send them to the registration desk to register again.',
    };
  }
  return null;
}

type StaffLike = { firstName?: unknown; lastName?: unknown; name?: unknown; email?: unknown } | null | undefined;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** "Sam K." for the person at the door, or their email when they have no name. */
export function staffLabel(user: StaffLike): string {
  const words = text(user?.name).split(/\s+/).filter(Boolean);
  const first = text(user?.firstName) || words[0] || '';
  const last = text(user?.lastName) || words.slice(1).join(' ');
  if (first) return last ? `${first} ${last[0].toUpperCase()}.` : first;
  return text(user?.email) || 'Staff';
}
