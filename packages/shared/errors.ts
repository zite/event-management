/**
 * The generated endpoint callers throw `Error("API call failed (409): {json}")`,
 * so the ZiteError sentence is inside the JSON. These pull it back out for
 * toasts and inline field errors.
 */
export type ApiError = { message: string; code: string | null; status: number | null };

const FALLBACK = 'Something went wrong on our side. Try again in a moment.';

export function apiError(error: unknown, fallback = FALLBACK): ApiError {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const match = /^API call failed \((\d+)\):\s*([\s\S]*)$/.exec(raw);
  if (!match) return { message: raw || fallback, code: null, status: null };
  const status = Number(match[1]);
  try {
    const body = JSON.parse(match[2]) as Record<string, unknown>;
    const nested = (body.error && typeof body.error === 'object' ? body.error : {}) as Record<string, unknown>;
    const pick = (...vals: unknown[]) => vals.find(v => typeof v === 'string' && v.trim()) as string | undefined;
    return {
      message: pick(body.userFacingMessage, nested.userFacingMessage, body.message, nested.message, body.error) ?? fallback,
      code: pick(body.code, nested.code) ?? null,
      status,
    };
  } catch {
    const text = match[2].trim();
    return { message: text && text.length < 200 ? text : fallback, code: null, status };
  }
}

export const errorText = (error: unknown, fallback?: string) => apiError(error, fallback).message;
