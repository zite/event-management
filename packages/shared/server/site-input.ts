import { ZiteError } from 'zitejs/start';
import { z, type ZodType, type ZodTypeDef } from 'zod/v3';
import { isHttpUrl } from '../format';

const words = (path: (string | number)[]) =>
  path
    .filter((p): p is string => typeof p === 'string')
    .map(p => p.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase())
    .join(' ');

/**
 * The platform hands `execute` whatever the caller sent, without checking it
 * against inputSchema. Public endpoints parse it themselves, and turn the
 * first problem into a sentence the person can act on.
 */
export function parseInput<T>(schema: ZodType<T, ZodTypeDef, unknown>, raw: unknown): T {
  const result = schema.safeParse(raw ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const custom = issue && issue.code === 'custom' ? issue.message : null;
  const written = issue && !/^(Required|Expected|Invalid|String must|Number must|Array must)/.test(issue.message) ? issue.message : null;
  const field = issue ? words(issue.path) : '';
  throw new ZiteError(custom ?? written ?? (field ? `Check the ${field} and try again.` : 'Something in the request isn’t right. Refresh and try again.'), 'BAD_REQUEST');
}

/**
 * A user-supplied link that ends up in an href. `z.string().url()` also
 * accepts `javascript:` URLs, so only http(s) passes.
 */
export const httpUrl = z.string().trim().max(2000).refine(isHttpUrl, 'Use a link that starts with https://.');
