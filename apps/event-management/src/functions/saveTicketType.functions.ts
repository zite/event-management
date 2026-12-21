import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { parseInput, ticketRowSchema } from '@project/shared/server/people-schemas';
import { loadTickets } from '@project/shared/server/readers';

const isoOrNull = z
  .string()
  .nullable()
  .optional()
  .transform(v => (v && v.trim() ? v.trim() : null))
  .refine(v => v === null || !Number.isNaN(new Date(v).getTime()), 'Enter a valid date and time.');

const inputSchema = z.object({
  id: z.string().optional(),
  name: z.string().max(120),
  description: z.string().max(2000).optional(),
  price: z.number().min(0, 'Price can’t be negative.').max(100_000),
  quantity: z.number().int('Quantity must be a whole number.').min(0, 'Quantity can’t be negative.').max(1_000_000),
  salesStart: isoOrNull,
  salesEnd: isoOrNull,
  visibility: z.enum(['Public', 'Hidden']),
  sortOrder: z.number().int().optional(),
});

export const saveTicketType = signedInFn({
  method: 'POST',
  description: 'Creates or edits a ticket: name, price, quantity, sales window and visibility',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const name = input.name.trim().replace(/\s+/g, ' ');
    if (!name) throw new ZiteError('Give the ticket a name.', 'BAD_REQUEST');
    if (input.salesStart && input.salesEnd && new Date(input.salesEnd) <= new Date(input.salesStart)) {
      throw new ZiteError('Sales must end after they start.', 'BAD_REQUEST');
    }

    const tickets = await loadTickets();
    const existing = input.id ? tickets.find(t => t.id === input.id) : undefined;
    if (input.id && !existing) throw new ZiteError('This ticket no longer exists. It may have been deleted.', 'NOT_FOUND');

    const description = input.description?.trim() ?? '';
    const record = {
      ticketName: name,
      price: Math.round(input.price * 100) / 100,
      quantity: input.quantity,
      salesStart: input.salesStart,
      salesEnd: input.salesEnd,
      visibility: input.visibility,
      // Blank descriptions are omitted rather than written as null.
      ...(description || existing?.description ? { description: description || null } : {}),
      sortOrder: input.sortOrder ?? existing?.sortOrder ?? tickets.reduce((max, t) => Math.max(max, t.sortOrder), 0) + 1,
    };

    let id = input.id;
    if (existing && id) await zite.ticketTypes.update({ id, record });
    else id = (await zite.ticketTypes.create({ record })).id;

    const saved = (await loadTickets()).find(t => t.id === id);
    if (!saved) throw new ZiteError('The ticket was saved but could not be read back. Refresh to see it.', 'NOT_FOUND');
    return saved;
  });

export type SaveTicketTypeInputType = NonNullable<Parameters<typeof saveTicketType>[0]>['data'];
