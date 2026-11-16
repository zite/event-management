import { z } from 'zod';
import { parseInput } from '@project/shared/server/ops-input';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite, type TasksRecordInput } from 'zitejs/db';
import { PRIORITIES, TASK_CATEGORIES, TASK_STATUSES, toTaskRow } from '@project/shared/server/ops-planning';

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2027-05-01.');

const inputSchema = z.object({
  id: z.string().optional(),
  task: z.string().trim().max(300).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  ownerId: z.string().nullable().optional(),
  dueDate: ymd.nullable().optional(),
  category: z.enum(TASK_CATEGORIES).nullable().optional(),
  priority: z.enum(PRIORITIES).nullable().optional(),
  notes: z.string().max(5000).optional(),
});

export default createEndpoint({
  description: 'Creates a planning task, or changes the fields given on an existing one (title, owner, due date, category, priority, status, notes)',
  inputSchema,
  outputSchema: z.object({
    id: z.string(),
    task: z.string(),
    status: z.enum(TASK_STATUSES),
    ownerId: z.string().nullable(),
    dueDate: z.string().nullable(),
    category: z.string().nullable(),
    priority: z.string().nullable(),
    notes: z.string(),
  }),
  execute: async ({ input: raw }) => {
    const input = parseInput(inputSchema, raw);
    const record: Partial<TasksRecordInput> = {};
    if (input.task !== undefined) {
      const title = input.task.trim();
      if (!title) throw new ZiteError('Give the task a title.', 'BAD_REQUEST');
      record.task = title;
    }
    if (input.status !== undefined) record.status = input.status;
    if (input.dueDate !== undefined) record.dueDate = input.dueDate;
    if (input.category !== undefined) record.category = input.category;
    if (input.priority !== undefined) record.priority = input.priority;
    if (input.notes !== undefined) record.notes = input.notes.trim();
    // A user field takes one id as a plain string, and '' clears it (stored as an empty list).
    if (input.ownerId !== undefined) record.owner = input.ownerId || '';

    let id = input.id;
    if (id) {
      const existing = await zite.tasks.findOne({ id });
      if (!existing) throw new ZiteError('That task was deleted. Refresh to see the current list.', 'NOT_FOUND');
      if (Object.keys(record).length) await zite.tasks.update({ id, record });
    } else {
      if (!record.task) throw new ZiteError('Give the task a title.', 'BAD_REQUEST');
      const created = await zite.tasks.create({ record: { status: 'To Do', ...record } });
      id = created.id;
    }
    const saved = await zite.tasks.findOne({ id });
    if (!saved) throw new ZiteError('The task didn’t save. Try again.', 'NOT_FOUND');
    return toTaskRow(saved as unknown as Record<string, unknown>);
  },
});
