import { useSyncExternalStore } from 'react';

/**
 * Connection health for the door. Every endpoint call goes through `tracked`,
 * so a request that hangs past SLOW_MS or fails to reach the server shows a
 * banner, while the screens themselves stay usable.
 */
export type Health = 'ok' | 'slow' | 'unreachable' | 'offline';

const SLOW_MS = 4000;
const started = new Map<number, number>();
const listeners = new Set<() => void>();
let seq = 0;
let unreachable = false;
let health: Health = 'ok';

function recompute() {
  const now = Date.now();
  const next: Health =
    typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'offline'
      : unreachable
        ? 'unreachable'
        : [...started.values()].some(t => now - t >= SLOW_MS)
          ? 'slow'
          : 'ok';
  if (next !== health) {
    health = next;
    listeners.forEach(l => l());
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    unreachable = false;
    recompute();
  });
  window.addEventListener('offline', recompute);
}

/** The caller throws `API call failed (status): body`; a TypeError means the request never arrived. */
function parseFailure(error: unknown): { status: number | null; body: string } | null {
  if (!(error instanceof Error)) return null;
  const m = /^API call failed \((\d+)\):\s*([\s\S]*)$/.exec(error.message);
  return m ? { status: Number(m[1]), body: m[2] } : null;
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  const f = parseFailure(error);
  return !!f && (f.status === 0 || f.status === 502 || f.status === 503 || f.status === 504);
}

/** A sentence for a toast or overlay, from whatever an endpoint call threw. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (isNetworkError(error)) return 'Can’t reach the server. Check the connection and try again.';
  const f = parseFailure(error);
  if (f) {
    try {
      const body = JSON.parse(f.body) as { message?: unknown; userFacingMessage?: unknown; error?: unknown };
      const nested = body.error as { message?: unknown; userFacingMessage?: unknown } | string | undefined;
      const candidates = [
        body.userFacingMessage,
        body.message,
        typeof nested === 'string' ? nested : nested?.userFacingMessage,
        typeof nested === 'string' ? undefined : nested?.message,
      ];
      const found = candidates.find((c): c is string => typeof c === 'string' && c.trim().length > 0);
      if (found) return found;
    } catch {
      if (f.body && f.body.length < 200 && !f.body.trim().startsWith('<')) return f.body;
    }
    return fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function tracked<T>(call: () => Promise<T>): Promise<T> {
  const id = ++seq;
  started.set(id, Date.now());
  const timer = setTimeout(recompute, SLOW_MS + 50);
  try {
    const result = await call();
    unreachable = false;
    return result;
  } catch (error) {
    unreachable = isNetworkError(error);
    throw error;
  } finally {
    clearTimeout(timer);
    started.delete(id);
    recompute();
  }
}

export function useHealth(): Health {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => health,
    () => 'ok',
  );
}
