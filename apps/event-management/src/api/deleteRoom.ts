import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { plural } from '@project/shared/format';
import { num, str } from '@project/shared/server/sql';

export default createEndpoint({
  description: 'Deletes a room, refusing while any session is still scheduled in it',
  inputSchema: z.object({ id: z.string() }),
  outputSchema: z.object({ id: z.string() }),
  execute: async ({ input }) => {
    const { rows } = await zite.sql({
      query: `
        SELECT r."roomName", (SELECT COUNT(*) FROM "RoomsSessions" rs JOIN "Sessions" s ON s.id = rs."sessionsId" WHERE rs."roomsId" = r.id) AS "sessionTotal"
        FROM "Rooms" r WHERE r.id = $1
      `,
      params: [input.id],
    });
    const room = rows[0];
    if (!room) return { id: input.id };
    const used = num(room.sessionTotal);
    if (used > 0) {
      throw new ZiteError(`${str(room.roomName)} still has ${plural(used, 'session')}. Move them to another room before deleting it.`, 'CONFLICT');
    }
    await zite.rooms.delete({ id: input.id });
    return { id: input.id };
  },
});
