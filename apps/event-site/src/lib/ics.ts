import { EVENT, eventDays } from '@project/shared/event';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** Long lines must be folded at 75 octets for strict calendar apps. */
const fold = (line: string) => {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join('\r\n');
};

/**
 * One calendar entry per event day, so a two-day event doesn't block the
 * night in between. Each day runs from the start time to the end time.
 */
export function eventIcs(opts: { code?: string; url?: string } = {}): string {
  const days = eventDays().length;
  const start = new Date(EVENT.startsAt).getTime();
  const end = new Date(EVENT.endsAt).getTime();
  const location = `${EVENT.venue.name}, ${EVENT.venue.address}, ${EVENT.venue.city}`;
  const description = [EVENT.tagline, opts.code ? `Confirmation code: ${opts.code}` : '', opts.url ?? ''].filter(Boolean).join('\n');
  const now = stamp(new Date());
  const events = Array.from({ length: days }, (_, i) => {
    const dayStart = new Date(start + i * 86_400_000);
    const dayEnd = new Date(end - (days - 1 - i) * 86_400_000);
    return [
      'BEGIN:VEVENT',
      `UID:${(opts.code ?? EVENT.codePrefix).toLowerCase()}-day${i + 1}@${EVENT.shortName.toLowerCase()}`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(dayStart)}`,
      `DTEND:${stamp(dayEnd)}`,
      `SUMMARY:${escape(days > 1 ? `${EVENT.name} · Day ${i + 1}` : EVENT.name)}`,
      `LOCATION:${escape(location)}`,
      `DESCRIPTION:${escape(description)}`,
      ...(opts.url ? [`URL:${opts.url}`] : []),
      'END:VEVENT',
    ];
  }).flat();
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${EVENT.shortName}//Event Site//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events, 'END:VCALENDAR']
    .map(fold)
    .join('\r\n');
}

export function downloadIcs(opts: { code?: string; url?: string } = {}) {
  const blob = new Blob([eventIcs(opts)], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = `${EVENT.shortName.toLowerCase()}-${new Date(EVENT.startsAt).getFullYear()}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
