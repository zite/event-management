import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { BUDGET_CATEGORIES, BUDGET_STATUSES, toBudgetRow } from '@project/shared/server/ops-planning';

const money = z.number().min(0, 'Amounts can’t be negative.').max(100_000_000);

const inputSchema = z.object({
  id: z.string().optional(),
  item: z.string().trim().min(1, 'Name the budget line.').max(200),
  category: z.enum(BUDGET_CATEGORIES),
  vendor: z.string().trim().max(200).optional(),
  planned: money,
  actual: money.optional(),
  status: z.enum(BUDGET_STATUSES),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2027-05-01.')
    .nullable()
    .optional(),
  notes: z.string().max(5000).optional(),
});

export default createEndpoint({
  description: 'Creates a budget line or saves changes to one: item, vendor, category, status, due date, planned and actual amounts',
  inputSchema,
  outputSchema: z.object({
    id: z.string(),
    item: z.string(),
    category: z.string().nullable(),
    vendor: z.string(),
    planned: z.number(),
    actual: z.number(),
    status: z.enum(BUDGET_STATUSES),
    dueDate: z.string().nullable(),
    notes: z.string(),
  }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const item = input.item.trim();
    if (!item) throw new ZiteError('Name the budget line.', 'BAD_REQUEST');
    if (!Number.isFinite(input.planned) || input.planned < 0) throw new ZiteError('Enter a planned amount of zero or more.', 'BAD_REQUEST');
    const record = {
      item,
      category: input.category,
      vendor: (input.vendor ?? '').trim(),
      planned: Math.round(input.planned),
      actual: Math.round(Math.max(0, input.actual ?? 0)),
      status: input.status,
      dueDate: input.dueDate ?? null,
      notes: (input.notes ?? '').trim(),
    };
    let id = input.id;
    if (id) {
      const existing = await zite.budgetItems.findOne({ id });
      if (!existing) throw new ZiteError('That budget line was deleted. Refresh to see the current budget.', 'NOT_FOUND');
      await zite.budgetItems.update({ id, record });
    } else {
      id = (await zite.budgetItems.create({ record })).id;
    }
    const saved = await zite.budgetItems.findOne({ id });
    if (!saved) throw new ZiteError('The budget line didn’t save. Try again.', 'NOT_FOUND');
    return toBudgetRow(saved as unknown as Record<string, unknown>);
  },
});
