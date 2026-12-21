import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { str } from '@project/shared/server/sql';

export const deleteSpeaker = signedInFn({
  method: 'POST',
  description: 'Deletes a speaker and takes them off every session they were on',
})
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: input }) => {
    const speaker = await zite.speakers.findOne({ id: input.id, fields: ['id'] });
    if (!speaker) return { id: input.id };
    const { rows } = await zite.sql({
      query: `
        SELECT ss."sessionsId" AS "sessionRef",
          COALESCE((SELECT json_agg(o."speakersId") FROM "SessionsSpeakers" o WHERE o."sessionsId" = ss."sessionsId" AND o."speakersId" <> $1), '[]'::json) AS "others"
        FROM "SessionsSpeakers" ss
        JOIN "Sessions" s ON s.id = ss."sessionsId"
        WHERE ss."speakersId" = $1
      `,
      params: [input.id],
    });
    for (const r of rows) {
      const others = (typeof r.others === 'string' ? JSON.parse(r.others) : r.others) as string[];
      await zite.sessions.update({ id: str(r.sessionRef), record: { speakers: others.length ? others : null } });
    }
    await zite.speakers.delete({ id: input.id });
    return { id: input.id };
  });
