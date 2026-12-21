import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { toTaskRow } from '@project/shared/server/ops-planning';

const taskSchema = z.object({
  id: z.string(),
  task: z.string(),
  status: z.enum(['To Do', 'In Progress', 'Done']),
  ownerId: z.string().nullable(),
  dueDate: z.string().nullable(),
  category: z.string().nullable(),
  priority: z.string().nullable(),
  notes: z.string(),
});

export const listTasks = signedInFn({
  method: 'GET',
  description: 'Lists every planning task with its owner, due date, category, priority and status',
})
  .validator(z.object({}))
  .handler(async () => {
    const { records } = await zite.tasks.findAll({ limit: 2000 });
    return { tasks: records.map(r => toTaskRow(r as unknown as Record<string, unknown>)) };
  });

export type ListTasksOutputType = Awaited<ReturnType<typeof listTasks>>;
