import { EVENT } from './event';

const tz = EVENT.timezone;

const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz });
const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz });
const longDayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: tz });
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: tz });
const shortDateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: tz });

const valid = (iso: string | null | undefined): iso is string => !!iso && !Number.isNaN(new Date(iso).getTime());

/** "9:30 AM" in the event's time zone. */
export function fmtTime(iso: string | null | undefined): string {
  return valid(iso) ? timeFmt.format(new Date(iso)) : '';
}

/** "9:30–10:15 AM" */
export function fmtTimeRange(start: string | null | undefined, end: string | null | undefined): string {
  if (!valid(start)) return '';
  if (!valid(end)) return fmtTime(start);
  const a = fmtTime(start);
  const b = fmtTime(end);
  const am = (s: string) => s.slice(-2);
  return am(a) === am(b) ? `${a.slice(0, -3)}–${b}` : `${a} – ${b}`;
}

/** "Thu, May 13" */
export function fmtDay(iso: string | null | undefined): string {
  return valid(iso) ? dayFmt.format(new Date(iso)) : '';
}

/** "Thursday, May 13" */
export function fmtLongDay(iso: string | null | undefined): string {
  return valid(iso) ? longDayFmt.format(new Date(iso)) : '';
}

/** "May 13, 2027" */
export function fmtDate(iso: string | null | undefined): string {
  return valid(iso) ? dateFmt.format(new Date(iso)) : '';
}

/** "May 13" */
export function fmtShortDate(iso: string | null | undefined): string {
  return valid(iso) ? shortDateFmt.format(new Date(iso)) : '';
}

/** "May 13, 9:30 AM" */
export function fmtDateTime(iso: string | null | undefined): string {
  return valid(iso) ? `${fmtShortDate(iso)}, ${fmtTime(iso)}` : '';
}

/** For a date-only field (YYYY-MM-DD), without shifting it across time zones. */
export function fmtCalendarDate(ymd: string | null | undefined, opts: { year?: boolean } = {}): string {
  if (!ymd) return '';
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '';
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(opts.year ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

/** "just now", "12 min ago", "3 days ago", "in 2 days" */
export function fmtRelative(iso: string | null | undefined, now: Date = new Date()): string {
  if (!valid(iso)) return '';
  const diff = new Date(iso).getTime() - now.getTime();
  const abs = Math.abs(diff);
  const future = diff > 0;
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (abs < minute) return 'just now';
  const say = (n: number, unit: string) => {
    const label = `${n} ${unit}${n === 1 ? '' : 's'}`;
    return future ? `in ${label}` : `${label} ago`;
  };
  if (abs < hour) return future ? `in ${Math.round(abs / minute)} min` : `${Math.round(abs / minute)} min ago`;
  if (abs < day) return say(Math.round(abs / hour), 'hour');
  if (abs < 30 * day) return say(Math.round(abs / day), 'day');
  return fmtDate(iso);
}

/** Days from today to a date-only value: negative when overdue. */
export function daysFromToday(ymd: string | null | undefined, now: Date = new Date()): number | null {
  if (!ymd) return null;
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (24 * 3600 * 1000));
}

const money0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** "$1,250" for whole amounts, "$49.50" otherwise. */
export function fmtMoney(n: number | null | undefined, opts: { free?: boolean } = {}): string {
  const v = Number(n ?? 0);
  if (opts.free && v === 0) return 'Free';
  return Number.isInteger(v) ? money0.format(v) : money2.format(v);
}

/** "$12.4k" for compact stat tiles. */
export function fmtMoneyCompact(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  if (Math.abs(v) < 10_000) return fmtMoney(Math.round(v));
  return `$${(v / 1000).toFixed(v < 100_000 ? 1 : 0).replace(/\.0$/, '')}k`;
}

export function fmtNumber(n: number | null | undefined): string {
  return new Intl.NumberFormat('en-US').format(Number(n ?? 0));
}

export function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${fmtNumber(n)} ${n === 1 ? one : many}`;
}

export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function firstName(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/** A stable 1–5 pigment index for a name, used for avatars and wordmarks. */
export function pigmentFor(name: string | null | undefined): 1 | 2 | 3 | 4 | 5 {
  let h = 0;
  for (const ch of name ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ((h % 5) + 1) as 1 | 2 | 3 | 4 | 5;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

/** Minutes between two instants. */
export function minutesBetween(start: string, end: string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000);
}

/** True for absolute http(s) URLs; `javascript:` and `data:` links fail. */
export function isHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

/** The URL when it is safe to put in an href, otherwise undefined. */
export function safeHref(value: string | null | undefined): string | undefined {
  return value && isHttpUrl(value) ? value : undefined;
}
