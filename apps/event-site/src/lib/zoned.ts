import { EVENT } from '@project/shared/event';

const parts = (d: Date) => {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: EVENT.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t: string) => Number(p.find(x => x.type === t)?.value ?? 0);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), mi: get('minute') };
};

const pad = (n: number) => String(n).padStart(2, '0');

/** An instant as a datetime-local value in the event's time zone. */
export function toEventInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const { y, m, d, h, mi } = parts(date);
  return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(mi)}`;
}

/** A datetime-local value read as the event's wall clock, back to an ISO instant. */
export function fromEventInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [y, m, d, h, mi] = match.slice(1).map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const seen = parts(new Date(guess));
  const offset = Date.UTC(seen.y, seen.m - 1, seen.d, seen.h, seen.mi) - guess;
  return new Date(guess - offset).toISOString();
}
