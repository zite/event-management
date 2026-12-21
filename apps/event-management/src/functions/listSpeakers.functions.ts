import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { loadSpeakers } from '@project/shared/server/readers';

const attachment = z.object({ url: z.string(), filename: z.string() });

export const listSpeakers = signedInFn({
  method: 'GET',
  description: 'Every speaker with their profile, travel, slides, sessions and what they still owe us',
})
  .validator(z.object({}))
  .handler(async () => loadSpeakers());

export type ListSpeakersOutputType = Awaited<ReturnType<typeof listSpeakers>>;
