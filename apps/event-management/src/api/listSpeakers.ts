import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { loadSpeakers } from '@project/shared/server/readers';

const attachment = z.object({ url: z.string(), filename: z.string() });

export default createEndpoint({
  description: 'Every speaker with their profile, travel, slides, sessions and what they still owe us',
  inputSchema: z.object({}),
  outputSchema: z.array(
    z.object({
      id: z.string(),
      fullName: z.string(),
      email: z.string(),
      jobTitle: z.string(),
      company: z.string(),
      bio: z.string(),
      headshot: z.string().nullable(),
      linkedIn: z.string(),
      status: z.enum(['Invited', 'Confirmed', 'Declined']),
      featured: z.boolean(),
      arrival: z.string().nullable(),
      departure: z.string().nullable(),
      needsHotel: z.boolean(),
      avNeeds: z.string(),
      slides: z.array(attachment),
      invitedAt: z.string().nullable(),
      internalNotes: z.string(),
      sessions: z.array(z.object({ id: z.string(), title: z.string(), startsAt: z.string().nullable(), endsAt: z.string().nullable(), roomName: z.string().nullable(), status: z.string() })),
      missing: z.array(z.string()),
    }),
  ),
  execute: async () => loadSpeakers(),
});
