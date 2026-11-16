import { EVENT } from '@project/shared/event';

/**
 * Wall-clock conversions in the event's time zone. Staff edit times as the
 * venue sees them, whatever zone their own laptop is in.
 */

const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: EVENT.timezone,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function zoneParts(ms: number) {
  const parts = partsFmt.formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value ?? 0);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour') % 24, mi: get('minute') };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Minutes after midnight, in the event's time zone. */
export function minuteOfDay(iso: string): number {
  const p = zoneParts(new Date(iso).getTime());
  return p.h * 60 + p.mi;
}

/** "09:30" for an <input type="time">. */
export function toTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const p = zoneParts(new Date(iso).getTime());
  return `${pad(p.h)}:${pad(p.mi)}`;
}

/** "2027-05-13T07:00" for an <input type="datetime-local">. */
export function toDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const p = zoneParts(new Date(iso).getTime());
  return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;
}

/** A calendar day and a wall-clock time at the venue, as an ISO instant. */
export function zonedToIso(day: string, hhmm: string): string | null {
  const [y, m, d] = day.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  if (![y, m, d, h, mi].every(Number.isFinite)) return null;
  const wall = Date.UTC(y, m - 1, d, h, mi);
  const offsetAt = (ms: number) => {
    const p = zoneParts(ms);
    return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - ms;
  };
  let ts = wall - offsetAt(wall);
  // Near a DST change the first guess can land on the other side of it.
  const second = offsetAt(ts);
  if (wall - second !== ts) ts = wall - second;
  return new Date(ts).toISOString();
}

export function fromDateTimeInput(value: string): string | null {
  if (!value) return null;
  const [day, time] = value.split('T');
  return time ? zonedToIso(day, time.slice(0, 5)) : null;
}

/** "9:00 AM" for minutes after midnight, without building a Date. */
export function clockLabel(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "09:30" for minutes after midnight. */
export function hhmm(minutes: number): string {
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

export function overlaps(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  return a.start < b.end && b.start < a.end;
}
