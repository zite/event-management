import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const listTeam = signedInFn({
  method: 'GET',
  description: 'Lists the people in this workspace who can own planning tasks',
})
  .validator(z.object({}))
  .handler(async () => {
    const { records } = await zite.auth.findAllUsers({ limit: 100 });
    const members = records.map(u => ({
      id: String(u.id),
      name: (u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || 'Teammate').trim(),
      email: u.email ?? '',
      image: u.image || null,
    }));
    members.sort((a, b) => a.name.localeCompare(b.name));
    return { members };
  });

export type ListTeamOutputType = Awaited<ReturnType<typeof listTeam>>;
