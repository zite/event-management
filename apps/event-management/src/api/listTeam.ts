import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';

export default createEndpoint({
  description: 'Lists the people in this workspace who can own planning tasks',
  inputSchema: z.object({}),
  outputSchema: z.object({
    members: z.array(z.object({ id: z.string(), name: z.string(), email: z.string(), image: z.string().nullable() })),
  }),
  execute: async () => {
    const { records } = await zite.auth.findAllUsers({ limit: 100 });
    const members = records.map(u => ({
      id: String(u.id),
      name: (u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || 'Teammate').trim(),
      email: u.email ?? '',
      image: u.image || null,
    }));
    members.sort((a, b) => a.name.localeCompare(b.name));
    return { members };
  },
});
