import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { eventDays } from '@project/shared/event';
import { loadSessions, loadSpeakers, loadTickets } from '@project/shared/server/readers';
import { loadPublicSponsors, toPublicTicket } from '@project/shared/server/site-public';

const ticket = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number(),
  state: z.enum(['On sale', 'Sold out', 'Not on sale', 'Sales ended']),
  remaining: z.number().nullable(),
  salesStart: z.string().nullable(),
  salesEnd: z.string().nullable(),
  hidden: z.boolean(),
});

const sessionSpeaker = z.object({ id: z.string(), fullName: z.string(), jobTitle: z.string(), company: z.string(), headshot: z.string().nullable() });

export const getSite = publicFn({
  method: 'GET',
  description: 'Everything the public site shows: tickets on sale, the published agenda, confirmed speakers and sponsors',
})
  .validator(z.object({}))
  .handler(async () => {
    const [tickets, sessions, speakers, sponsors] = await Promise.all([
      loadTickets(),
      loadSessions({ publishedOnly: true }),
      loadSpeakers({ confirmedOnly: true }),
      loadPublicSponsors(),
    ]);

    const publishedIds = new Set(sessions.map(s => s.id));
    const rooms = new Set(sessions.map(s => s.roomId).filter(Boolean));

    return {
      tickets: tickets.filter(t => t.visibility === 'Public').map(toPublicTicket),
      sessions: sessions.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        track: s.track,
        type: s.type,
        roomName: s.roomName,
        speakers: s.speakers
          .filter(sp => sp.status === 'Confirmed')
          .map(sp => ({ id: sp.id, fullName: sp.fullName, jobTitle: sp.jobTitle, company: sp.company, headshot: sp.headshot })),
      })),
      speakers: speakers.map(sp => ({
        id: sp.id,
        fullName: sp.fullName,
        jobTitle: sp.jobTitle,
        company: sp.company,
        bio: sp.bio,
        headshot: sp.headshot,
        linkedIn: sp.linkedIn,
        featured: sp.featured,
        sessions: sp.sessions
          .filter(s => publishedIds.has(s.id))
          .map(s => ({ id: s.id, title: s.title, startsAt: s.startsAt, endsAt: s.endsAt, roomName: s.roomName })),
      })),
      sponsors,
      stats: {
        days: eventDays().length,
        sessions: sessions.filter(s => s.type !== 'Break').length,
        rooms: rooms.size,
        speakers: speakers.length,
      },
    };
  });

export type GetSiteOutputType = Awaited<ReturnType<typeof getSite>>;
