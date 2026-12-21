import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { plural } from '@project/shared/format';
import { num, str } from '@project/shared/server/sql';

export const deleteRoom = signedInFn({
  method: 'POST',
  description: 'Deletes a room, refusing while any session is still scheduled in it',
})
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: input }) => {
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
  });
