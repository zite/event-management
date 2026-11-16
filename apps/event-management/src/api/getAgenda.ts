import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { eventDays } from '@project/shared/event';
import { loadRooms, loadSessions, loadSpeakers } from '@project/shared/server/readers';

const speakerChip = z.object({ id: z.string(), fullName: z.string(), jobTitle: z.string(), company: z.string(), headshot: z.string().nullable(), status: z.string() });

export default createEndpoint({
  description: 'The agenda editor’s data: rooms, every session with its room and speakers, the speaker list and the event days',
  inputSchema: z.object({}),
  outputSchema: z.object({
    rooms: z.array(z.object({ id: z.string(), name: z.string(), capacity: z.number(), floor: z.string(), notes: z.string(), sortOrder: z.number(), sessionCount: z.number() })),
    sessions: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        startsAt: z.string().nullable(),
        endsAt: z.string().nullable(),
        track: z.string().nullable(),
        type: z.string().nullable(),
        status: z.enum(['Draft', 'Published']),
        roomId: z.string().nullable(),
        roomName: z.string().nullable(),
        speakers: z.array(speakerChip),
      }),
    ),
    speakers: z.array(z.object({ id: z.string(), fullName: z.string(), company: z.string(), headshot: z.string().nullable(), status: z.string() })),
    days: z.array(z.string()),
  }),
  execute: async () => {
    const [rooms, sessions, speakers] = await Promise.all([loadRooms(), loadSessions(), loadSpeakers()]);
    return {
      rooms,
      sessions,
      speakers: speakers.map(s => ({ id: s.id, fullName: s.fullName, company: s.company, headshot: s.headshot, status: s.status })),
      days: eventDays(),
    };
  },
});
