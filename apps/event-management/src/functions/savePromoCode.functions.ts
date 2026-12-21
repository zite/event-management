import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { loadTickets } from '@project/shared/server/readers';
import { str } from '@project/shared/server/sql';
import { parseInput } from '@project/shared/server/people-schemas';

const inputSchema = z.object({
  id: z.string().optional(),
  code: z.string().max(40),
  discountPercent: z.number().min(0, 'Discount can’t be negative.').max(100, 'Discount can’t be more than 100%.'),
  maxUses: z.number().int('Max uses must be a whole number.').min(1, 'Max uses must be at least 1, or blank for no limit.').nullable().optional(),
  ticketIds: z.array(z.string()).max(50).optional(),
  active: z.boolean(),
  notes: z.string().max(2000).optional(),
});

export const savePromoCode = signedInFn({
  method: 'POST',
  description: 'Creates or edits a promo code: the code, discount, use limit, tickets it applies to and whether it is on',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const code = input.code.trim().toUpperCase().replace(/\s+/g, '');
    if (code.length < 3) throw new ZiteError('Codes need at least 3 characters.', 'BAD_REQUEST');
    if (!/^[A-Z0-9_-]+$/.test(code)) throw new ZiteError('Use letters, numbers, dashes and underscores only.', 'BAD_REQUEST');

    const [{ rows: clashes }, tickets] = await Promise.all([
      zite.sql({ query: `SELECT p.id FROM "PromoCodes" p WHERE UPPER(p."code") = $1`, params: [code] }),
      loadTickets(),
    ]);
    if (clashes.some(r => str(r.id) !== input.id)) throw new ZiteError(`There’s already a code called ${code}.`, 'CONFLICT');

    const known = new Set(tickets.map(t => t.id));
    const ticketIds = Array.from(new Set(input.ticketIds ?? [])).filter(id => known.has(id));
    const notes = input.notes?.trim() ?? '';

    let existingNotes = '';
    if (input.id) {
      const existing = await zite.promoCodes.findOne({ id: input.id, fields: ['id', 'notes'] });
      if (!existing) throw new ZiteError('This promo code no longer exists. It may have been deleted.', 'NOT_FOUND');
      existingNotes = existing.notes ?? '';
    }

    const record = {
      code,
      discountPercent: Math.round(input.discountPercent),
      maxUses: input.maxUses ?? null,
      ticketTypes: ticketIds.length ? ticketIds : null,
      active: input.active,
      ...(notes || existingNotes ? { notes: notes || null } : {}),
    };

    if (input.id) {
      await zite.promoCodes.update({ id: input.id, record });
      return { id: input.id, code };
    }
    const created = await zite.promoCodes.create({ record });
    return { id: created.id, code };
  });

export type SavePromoCodeInputType = NonNullable<Parameters<typeof savePromoCode>[0]>['data'];
