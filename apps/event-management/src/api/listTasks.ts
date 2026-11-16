import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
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

export default createEndpoint({
  description: 'Lists every planning task with its owner, due date, category, priority and status',
  inputSchema: z.object({}),
  outputSchema: z.object({ tasks: z.array(taskSchema) }),
  execute: async () => {
    const { records } = await zite.tasks.findAll({ limit: 2000 });
    return { tasks: records.map(r => toTaskRow(r as unknown as Record<string, unknown>)) };
  },
});
