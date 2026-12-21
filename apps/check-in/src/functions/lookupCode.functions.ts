import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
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

export const lookupCode = signedInFn({
  method: 'POST',
  description: 'Finds the attendee for a scanned or typed confirmation code and says whether they can go in',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = parseInput(Input, raw, 'Scan a ticket or type a confirmation code.');
    const code = codeFrom(input.code);
    const hasBody = code.split('-')[1]?.length > 0;
    const attendee = hasBody ? await loadAttendee({ code }) : null;
    return { code, attendee, outcome: doorOutcome(attendee) };
  });
