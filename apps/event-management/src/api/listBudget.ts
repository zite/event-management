import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { BUDGET_CATEGORIES, toBudgetRow } from '@project/shared/server/ops-planning';

const CATEGORY_ORDER = `CASE b."category" ${BUDGET_CATEGORIES.map((c, i) => `WHEN '${c.replace(/'/g, "''")}' THEN ${i}`).join(' ')} ELSE 99 END`;

export default createEndpoint({
  description: 'Lists every budget line with planned and actual amounts, plus totals and a planned-versus-actual summary per category',
  inputSchema: z.object({}),
  outputSchema: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        item: z.string(),
        category: z.string().nullable(),
        vendor: z.string(),
        planned: z.number(),
        actual: z.number(),
        status: z.enum(['Estimated', 'Committed', 'Paid']),
        dueDate: z.string().nullable(),
        notes: z.string(),
      }),
    ),
    totals: z.object({ planned: z.number(), actual: z.number(), remaining: z.number(), overCount: z.number(), overAmount: z.number() }),
    byCategory: z.array(z.object({ category: z.string(), planned: z.number(), actual: z.number() })),
  }),
  execute: async () => {
    const { rows } = await zite.sql({
      query: `
        SELECT b.id, b."item", b."category", b."vendor", b."planned", b."actual", b."status", b."dueDate", b."notes"
        FROM "BudgetItems" b
        ORDER BY ${CATEGORY_ORDER}, b."planned" DESC NULLS LAST, b."item" ASC
      `,
    });
    const items = rows.map(toBudgetRow);
    const planned = items.reduce((s, i) => s + i.planned, 0);
    const actual = items.reduce((s, i) => s + i.actual, 0);
    const over = items.filter(i => i.actual > i.planned);

    const byCategoryMap = new Map<string, { category: string; planned: number; actual: number }>();
    for (const i of items) {
      const key = i.category ?? 'Uncategorized';
      const entry = byCategoryMap.get(key) ?? { category: key, planned: 0, actual: 0 };
      entry.planned += i.planned;
      entry.actual += i.actual;
      byCategoryMap.set(key, entry);
    }

    return {
      items,
      totals: {
        planned,
        actual,
        remaining: planned - actual,
        overCount: over.length,
        overAmount: over.reduce((s, i) => s + (i.actual - i.planned), 0),
      },
      byCategory: [...byCategoryMap.values()],
    };
  },
});
