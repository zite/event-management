import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { doorOutcome } from '@project/shared/server/checkin-door';
import { parseInput } from '@project/shared/server/checkin-input';
import { normalizeCode } from '@project/shared/server/codes';
import { attendeeRowSchema } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';

/** A scan can be the bare code or a ticket link that ends in it. */
function codeFrom(raw: string): string {
  const trimmed = raw.trim();
  const fromLink = /\/ticket\/([^/?#\s]+)/i.exec(trimmed);
  return normalizeCode(fromLink ? decodeURIComponent(fromLink[1]) : trimmed);
}

const Input = z.object({ code: z.string().max(300) });

export default createEndpoint({
  description: 'Finds the attendee for a scanned or typed confirmation code and says whether they can go in',
  inputSchema: Input,
  outputSchema: z.object({
    code: z.string(),
    attendee: attendeeRowSchema.nullable(),
    outcome: z.enum(['ok', 'already', 'waitlisted', 'cancelled', 'notFound']),
  }),
  execute: async ({ input: raw }) => {
    const input = parseInput(Input, raw, 'Scan a ticket or type a confirmation code.');
    const code = codeFrom(input.code);
    const hasBody = code.split('-')[1]?.length > 0;
    const attendee = hasBody ? await loadAttendee({ code }) : null;
    return { code, attendee, outcome: doorOutcome(attendee) };
  },
});
