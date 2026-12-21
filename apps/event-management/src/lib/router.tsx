import { Link as RouterLink, useLocation, useRouter, type AnyRouter } from '@tanstack/react-router';
import { useEffect, useMemo, type AnchorHTMLAttributes } from 'react';

/**
 * Each screen has its own address (/attendees/abc?status=Waitlisted). Screens read the
 * address through `useRoute` and change it with `navigate` / `setQuery`.
 */
export type Route = { path: string; segments: string[]; query: URLSearchParams };

/** Search values as plain strings, whatever type the router parsed them into. */
export function toQuery(search: Record<string, unknown>): URLSearchParams {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) {
    if (v === null || v === undefined || v === '') continue;
    query.set(k, typeof v === 'string' ? v : String(v));
  }
  return query;
}

export function useRoute(): Route {
  const pathname = useLocation({ select: l => l.pathname });
  const search = useLocation({ select: l => l.search }) as Record<string, unknown>;
  const qs = toQuery(search).toString();
  return useMemo(() => {
    const path = pathname === '/' ? '/overview' : pathname;
    return { path, segments: path.split('/').filter(Boolean), query: new URLSearchParams(qs) };
  }, [pathname, qs]);
}

let current: AnyRouter | null = null;

/** Called once by the app layout so `navigate` works outside components. */
export function useRegisterRouter() {
  const router = useRouter();
  current = router;
  useEffect(() => {
    current = router;
  }, [router]);
}

function split(to: string) {
  const clean = to.replace(/^#/, '');
  const [pathPart, queryPart = ''] = clean.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return { path, search: Object.fromEntries(new URLSearchParams(queryPart)) };
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const { path, search } = split(to);
  void current?.navigate({ to: path, search, replace: opts.replace });
}

/** Replace query params on the current route without adding history entries. */
export function setQuery(patch: Record<string, string | null | undefined>) {
  if (!current) return;
  const loc = current.state.location;
  const query = toQuery(loc.search as Record<string, unknown>);
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === '') query.delete(k);
    else query.set(k, v);
  }
  void current.navigate({ to: loc.pathname, search: Object.fromEntries(query), replace: true });
}

export function Link({ to, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { path, search } = split(to);
  return <RouterLink to={path} search={search} {...props} />;
}
