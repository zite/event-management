import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { eventDays } from '@project/shared/event';
import { loadRooms, loadSessions, loadSpeakers } from '@project/shared/server/readers';

const speakerChip = z.object({ id: z.string(), fullName: z.string(), jobTitle: z.string(), company: z.string(), headshot: z.string().nullable(), status: z.string() });

export const getAgenda = signedInFn({
  method: 'GET',
  description: 'The agenda editor’s data: rooms, every session with its room and speakers, the speaker list and the event days',
})
  .validator(z.object({}))
  .handler(async () => {
    const [rooms, sessions, speakers] = await Promise.all([loadRooms(), loadSessions(), loadSpeakers()]);
    return {
      rooms,
      sessions,
      speakers: speakers.map(s => ({ id: s.id, fullName: s.fullName, company: s.company, headshot: s.headshot, status: s.status })),
      days: eventDays(),
    };
  });

export type GetAgendaOutputType = Awaited<ReturnType<typeof getAgenda>>;
