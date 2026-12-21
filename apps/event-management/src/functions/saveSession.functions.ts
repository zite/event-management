import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';

const TRACKS = ['Product', 'Engineering', 'Design', 'Leadership', 'General'] as const;
const TYPES = ['Keynote', 'Talk', 'Workshop', 'Panel', 'Break', 'Networking'] as const;

const Input = z.object({
  id: z.string().optional(),
  title: z.string().trim(),
  description: z.string().trim(),
  startsAt: z.string(),
  endsAt: z.string(),
  roomId: z.string().nullable(),
  track: z.enum(TRACKS),
  type: z.enum(TYPES),
  speakerIds: z.array(z.string()),
  status: z.enum(['Draft', 'Published']),
});

export const saveSession = signedInFn({
  method: 'POST',
  description: 'Creates or updates a session: its time, room, track, type, speakers and whether it is published',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = Input.parse(raw);
    if (!input.title) throw new ZiteError('Give the session a title.', 'BAD_REQUEST');
    const start = new Date(input.startsAt);
    const end = new Date(input.endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new ZiteError('Set a start and end time.', 'BAD_REQUEST');
    if (end <= start) throw new ZiteError('The session has to end after it starts.', 'BAD_REQUEST');

    if (input.roomId) {
      const room = await zite.rooms.findOne({ id: input.roomId, fields: ['id'] });
      if (!room) throw new ZiteError('That room no longer exists. Pick another one.', 'NOT_FOUND');
    }
    const speakerIds = Array.from(new Set(input.speakerIds));

    const record = {
      sessionTitle: input.title,
      description: input.description,
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      room: input.roomId ? [input.roomId] : null,
      track: input.track,
      type: input.type,
      speakers: speakerIds.length ? speakerIds : null,
      status: input.status,
    };

    if (input.id) {
      const existing = await zite.sessions.findOne({ id: input.id, fields: ['id'] });
      if (!existing) throw new ZiteError('This session was deleted. Refresh to see the latest agenda.', 'NOT_FOUND');
      await zite.sessions.update({ id: input.id, record });
      return { id: input.id };
    }
    const created = await zite.sessions.create({ record });
    return { id: created.id };
  });

export type SaveSessionInputType = NonNullable<Parameters<typeof saveSession>[0]>['data'];
