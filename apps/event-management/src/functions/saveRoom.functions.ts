import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { num } from '@project/shared/server/sql';

const Input = z.object({
  id: z.string().optional(),
  name: z.string().trim(),
  capacity: z.number().int().min(0).max(100000),
  floor: z.string().trim(),
  notes: z.string().trim(),
});

export const saveRoom = signedInFn({
  method: 'POST',
  description: 'Creates or updates a room: its name, floor, capacity and notes',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = Input.parse(raw);
    if (!input.name) throw new ZiteError('Give the room a name.', 'BAD_REQUEST');

    const { rows } = await zite.sql({
      query: `SELECT r.id, r."roomName" FROM "Rooms" r WHERE LOWER(r."roomName") = LOWER($1) LIMIT 1`,
      params: [input.name],
    });
    if (rows[0] && rows[0].id !== input.id) throw new ZiteError(`There’s already a room called ${String(rows[0].roomName)}.`, 'CONFLICT');

    const record = { roomName: input.name, capacity: input.capacity, floor: input.floor, notes: input.notes };
    if (input.id) {
      await zite.rooms.update({ id: input.id, record });
      return { id: input.id };
    }
    const last = await zite.sql({ query: `SELECT MAX(r."sortOrder") AS "lastSort" FROM "Rooms" r` });
    const created = await zite.rooms.create({ record: { ...record, sortOrder: num(last.rows[0]?.lastSort) + 1 } });
    return { id: created.id };
  });

export type SaveRoomInputType = NonNullable<Parameters<typeof saveRoom>[0]>['data'];
