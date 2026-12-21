import { createZiteRouter } from 'zitejs/start';
import { routeTree } from './routeTree.gen';

/** Plain query strings (?status=Waitlisted), so links in emails and bookmarks keep their shape. */
const parseSearch = (s: string) => Object.fromEntries(new URLSearchParams(s.replace(/^\?/, '')));
const stringifySearch = (search: Record<string, unknown>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
};

export function getRouter() {
  return createZiteRouter({ routeTree, defaultPreload: 'intent', parseSearch, stringifySearch });
}
