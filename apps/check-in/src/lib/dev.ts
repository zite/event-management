/**
 * Query-string switches for reviewing states that are hard to reach by hand
 * (camera prompts, overlays). Development builds only: always null in production.
 */
export function devParam(name: string): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}
