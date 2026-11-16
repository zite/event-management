/**
 * Coercions for rows from zite.sql(). Aggregates arrive as strings, date-only
 * fields as full ISO timestamps, links and attachments as JSON.
 */

export const str = (v: unknown): string => (v == null ? '' : String(v));

export const strOrNull = (v: unknown): string | null => (v == null || v === '' ? null : String(v));

export const num = (v: unknown): number => {
  if (v == null || v === '') return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const bool = (v: unknown): boolean => v === true || v === 'true' || v === 't' || v === 1;

export const isoOrNull = (v: unknown): string | null => {
  if (v == null || v === '') return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

/** Date-only fields: keep the calendar day. */
export const ymdOrNull = (v: unknown): string | null => (v == null || v === '' ? null : String(v).slice(0, 10));

/** First id of a linked-record value from the table client. */
export const linkId = (v: string | string[] | null | undefined): string | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

export const linkIds = (v: string | string[] | null | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

/** First attachment URL from either a table-client value or a SQL JSON value. */
export function attachmentUrl(v: unknown): string | null {
  let value = v;
  if (typeof value === 'string') {
    if (/^https?:\/\//.test(value)) return value;
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) {
    const first = value[0] as { url?: unknown } | undefined;
    return first && typeof first.url === 'string' ? first.url : null;
  }
  if (value && typeof value === 'object' && typeof (value as { url?: unknown }).url === 'string') {
    return (value as { url: string }).url;
  }
  return null;
}

/** All attachments as { url, filename }. */
export function attachments(v: unknown): { url: string; filename: string }[] {
  let value = v;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value
    .map(a => a as { url?: unknown; filename?: unknown; originalName?: unknown })
    .filter(a => typeof a.url === 'string')
    .map(a => ({ url: a.url as string, filename: String(a.originalName ?? a.filename ?? 'File') }));
}

/** Escape LIKE wildcards in user search text. */
export const likeTerm = (q: string) => `%${q.trim().replace(/[\\%_]/g, m => `\\${m}`)}%`;
