import { EVENT } from '@project/shared/event';

/**
 * <input type="datetime-local"> has no time zone, so sales windows are typed
 * and shown as wall-clock time at the venue, whatever the browser's zone is.
 */

const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: EVENT.timezone,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function wallParts(ms: number) {
  const get = (type: string) => Number(partsFmt.formatToParts(new Date(ms)).find(p => p.type === type)?.value ?? 0);
  return { y: get('year'), mo: get('month'), d: get('day'), h: get('hour') % 24, mi: get('minute'), s: get('second') };
}

/** How far the event's zone is ahead of UTC at this instant, in ms. */
function offsetAt(ms: number) {
  const p = wallParts(ms);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO instant → "2027-05-02T09:00" at the venue. */
export function toEventInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return '';
  const p = wallParts(ms);
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;
}

/** "2027-05-02T09:00" at the venue → ISO instant, or null when blank or invalid. */
export function fromEventInput(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ms = guess - offsetAt(guess);
  // Across a DST change the offset at the answer can differ from the guess's.
  const again = guess - offsetAt(ms);
  if (again !== ms) ms = again;
  return new Date(ms).toISOString();
}

export const zoneLabel = `${EVENT.timezoneLabel}, ${EVENT.timezone.replace(/_/g, ' ')}`;
