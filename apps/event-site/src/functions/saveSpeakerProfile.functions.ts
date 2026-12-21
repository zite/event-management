import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { loadSpeakers } from '@project/shared/server/readers';
import { httpUrl, parseInput } from '@project/shared/server/site-input';

const isoOrEmpty = z
  .string()
  .nullable()
  .optional()
  .refine(v => !v || !Number.isNaN(new Date(v).getTime()), 'Use a valid date and time.');

const Input = z.object({
  jobTitle: z.string().trim().max(120),
  company: z.string().trim().max(120),
  linkedIn: z.string().trim().max(300),
  bio: z.string().trim().max(1200, 'Keep your bio under 1,200 characters.'),
  headshotUrl: httpUrl.optional(),
  arrival: isoOrEmpty,
  departure: isoOrEmpty,
  needsHotel: z.boolean(),
  avNeeds: z.string().trim().max(1000),
  slides: z.array(z.object({ url: httpUrl, filename: z.string().max(200) })).max(10).optional(),
});

export const saveSpeakerProfile = signedInFn({
  method: 'POST',
  description: 'Save the signed-in speaker’s profile, travel, AV needs and slides',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(Input, raw);
    const speaker = (await loadSpeakers({ email: context.user.email })).find(s => s.status !== 'Declined');
    if (!speaker) throw new ZiteError('Only speakers can edit a speaker profile.', 'FORBIDDEN');
    if (input.arrival && input.departure && new Date(input.departure) < new Date(input.arrival)) {
      throw new ZiteError('Departure has to be after arrival.', 'BAD_REQUEST');
    }
    const linkedIn = input.linkedIn && !/^https?:\/\//i.test(input.linkedIn) ? `https://${input.linkedIn}` : input.linkedIn;

    await zite.speakers.update({
      id: speaker.id,
      record: {
        jobTitle: input.jobTitle,
        company: input.company,
        linkedIn,
        bio: input.bio,
        arrival: input.arrival || null,
        departure: input.departure || null,
        needsHotel: input.needsHotel,
        avNeeds: input.avNeeds,
        ...(input.headshotUrl ? { headshot: [{ url: input.headshotUrl, filename: `${speaker.fullName.replace(/\W+/g, '-').toLowerCase()}.jpg` }] } : {}),
        ...(input.slides ? { slides: input.slides.length ? input.slides : null } : {}),
      },
    });

    const after = (await loadSpeakers({ email: context.user.email })).find(s => s.id === speaker.id);
    return { missing: after?.missing ?? [] };
  });

export type SaveSpeakerProfileInputType = NonNullable<Parameters<typeof saveSpeakerProfile>[0]>['data'];
