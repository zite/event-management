import type { z } from 'zod/v3';
import { ZiteError } from 'zitejs/start';

/**
 * The platform passes endpoint input through without checking inputSchema,
 * so the Check-in endpoints parse it themselves and answer bad input with a
 * sentence instead of a crash.
 */
export function parseInput<T extends z.ZodTypeAny>(schema: T, raw: unknown, message: string): z.infer<T> {
  const result = schema.safeParse(raw ?? {});
  if (!result.success) throw new ZiteError(message, 'BAD_REQUEST');
  return result.data;
}
