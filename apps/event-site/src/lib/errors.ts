export type ApiError = { message: string; code: string | null };

const FALLBACK = 'Something went wrong on our side. Try again in a moment.';

const STATUS_CODE: Record<string, string> = {
  '400': 'BAD_REQUEST',
  '401': 'UNAUTHORIZED',
  '403': 'FORBIDDEN',
  '404': 'NOT_FOUND',
  '409': 'CONFLICT',
  '429': 'RATE_LIMITED',
};

function pickMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const nested = b.error && typeof b.error === 'object' ? (b.error as Record<string, unknown>) : null;
  const candidates = [b.userFacingMessage, nested?.userFacingMessage, b.message, nested?.message, typeof b.error === 'string' ? b.error : null];
  const found = candidates.find(c => typeof c === 'string' && c.trim());
  return (found as string | undefined) ?? null;
}

function pickCode(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const nested = b.error && typeof b.error === 'object' ? (b.error as Record<string, unknown>) : null;
  const code = b.code ?? nested?.code;
  return typeof code === 'string' ? code : null;
}

/**
 * The generated caller throws `API call failed (409): {"message": ...}`.
 * Pull out the sentence the endpoint wrote and its code, so the UI can show
 * the person something they can act on.
 */
export function apiError(err: unknown): ApiError {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const match = /^API call failed \((\d{3})\):\s*([\s\S]*)$/.exec(raw);
  if (!match) return { message: raw || FALLBACK, code: null };
  const [, status, body] = match;
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(body);
  } catch {
    parsed = null;
  }
  const message = pickMessage(parsed) ?? (body && body.length < 200 && !body.trim().startsWith('<') ? body : null);
  const code = pickCode(parsed) ?? STATUS_CODE[status] ?? null;
  return { message: message && !/^internal server error$/i.test(message) ? message : FALLBACK, code };
}

export const errorMessage = (err: unknown) => apiError(err).message;
