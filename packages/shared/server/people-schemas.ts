import { ZiteError } from 'zitejs/start';
import { z } from 'zod/v3';

/**
 * Output shapes for the attendee, ticket and promo code endpoints. They
 * document the rows from readers.ts; the runtime never validates them.
 */

export const attendeeRowSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  company: z.string(),
  jobTitle: z.string(),
  phone: z.string(),
  status: z.enum(['Confirmed', 'Waitlisted', 'Cancelled']),
  code: z.string(),
  ticketId: z.string().nullable(),
  ticketName: z.string().nullable(),
  promoCode: z.string().nullable(),
  amountDue: z.number(),
  paymentStatus: z.string().nullable(),
  paymentReference: z.string(),
  source: z.string().nullable(),
  sponsorId: z.string().nullable(),
  sponsorName: z.string().nullable(),
  dietaryNeeds: z.string(),
  checkedInAt: z.string().nullable(),
  checkedInBy: z.string(),
  registeredAt: z.string().nullable(),
  notes: z.string(),
});

export const ticketRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number(),
  quantity: z.number(),
  salesStart: z.string().nullable(),
  salesEnd: z.string().nullable(),
  visibility: z.enum(['Public', 'Hidden']),
  sortOrder: z.number(),
  sold: z.number(),
  waitlisted: z.number(),
  checkedIn: z.number(),
  revenue: z.number(),
  remaining: z.number(),
  state: z.enum(['On sale', 'Sold out', 'Not on sale', 'Sales ended']),
});

export const promoRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  discountPercent: z.number(),
  maxUses: z.number().nullable(),
  active: z.boolean(),
  notes: z.string(),
  uses: z.number(),
  everUsed: z.number(),
  tickets: z.array(z.object({ id: z.string(), name: z.string(), visibility: z.string() })),
});

export type PromoRow = z.infer<typeof promoRowSchema>;

/** Who did it, for "checked in by" and similar fields. */
export function staffName(user: { firstName?: unknown; lastName?: unknown; name?: unknown; email?: unknown } | null | undefined): string {
  const full = [user?.firstName, user?.lastName].filter(v => typeof v === 'string' && v.trim()).join(' ').trim();
  if (full) return full;
  if (typeof user?.name === 'string' && user.name.trim()) return user.name.trim();
  return typeof user?.email === 'string' ? user.email : 'Staff';
}

/**
 * The platform passes endpoint input through without checking it against
 * inputSchema, so endpoints parse it themselves. The first problem becomes a
 * BAD_REQUEST the person can act on.
 */
export function parseInput<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.output<S> {
  const result = schema.safeParse(raw ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue?.path.join('.');
  const message = issue?.message && !/^(Required|Invalid|Expected|Number must|String must|Array must)/.test(issue.message) ? issue.message : `Check ${field || 'the request'} and try again.`;
  throw new ZiteError(message, 'BAD_REQUEST');
}
