import type { ZodType } from 'zod/v3';
import { ZiteError } from 'zitejs/start';

/**
 * The platform does not enforce an endpoint's inputSchema, so endpoints that
 * write or send parse their input here. Messages written for people pass
 * through; zod's own wording is replaced with a plain sentence.
 */
export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const written = issue?.message && /^[A-Z].*\.$/.test(issue.message) && !/^(Expected|Invalid|Required|String must|Number must)/.test(issue.message);
  if (written) throw new ZiteError(issue.message, 'BAD_REQUEST');
  const field = issue?.path?.length ? String(issue.path[issue.path.length - 1]) : 'request';
  throw new ZiteError(`The ${field} value isn’t valid. Check it and try again.`, 'BAD_REQUEST');
}
