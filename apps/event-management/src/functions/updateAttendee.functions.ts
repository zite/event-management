import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { EMAIL_RE, normalizeEmail } from '@project/shared/format';
import { attendeeRowSchema, parseInput } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';
import { str } from '@project/shared/server/sql';

const TEXT_FIELDS = ['company', 'jobTitle', 'phone', 'dietaryNeeds', 'notes'] as const;

const inputSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().max(200).optional(),
  email: z.string().max(320).optional(),
  company: z.string().max(200).optional(),
  jobTitle: z.string().max(200).optional(),
  phone: z.string().max(60).optional(),
  dietaryNeeds: z.string().max(500).optional(),
  notes: z.string().max(4000).optional(),
});

export const updateAttendee = signedInFn({
  method: 'POST',
  description: 'Edits an attendee’s contact details and notes',
})
  .validator(inputSchema)
  .handler(async ({ data: raw }) => {
    const input = parseInput(inputSchema, raw);
    const before = await loadAttendee({ id: input.id });
    if (!before) throw new ZiteError('This attendee no longer exists. They may have been deleted.', 'NOT_FOUND');

    const record: Record<string, string | null> = {};

    if (input.fullName !== undefined) {
      const fullName = input.fullName.trim().replace(/\s+/g, ' ');
      if (fullName.length < 2) throw new ZiteError('Add a full name.', 'BAD_REQUEST');
      record.fullName = fullName;
    }

    if (input.email !== undefined) {
      const email = normalizeEmail(input.email);
      if (!EMAIL_RE.test(email)) throw new ZiteError('Add a valid email address.', 'BAD_REQUEST');
      if (email !== normalizeEmail(before.email)) {
        const { rows } = await zite.sql({
          query: `
            SELECT a."fullName", a."confirmationCode" FROM "Attendees" a
            WHERE LOWER(a."email") = $1 AND a.id <> $2 AND a."status" <> 'Cancelled'
            LIMIT 1
          `,
          params: [email, input.id],
        });
        if (rows[0]) {
          throw new ZiteError(`${email} already belongs to ${str(rows[0].fullName)} (${str(rows[0].confirmationCode)}).`, 'CONFLICT');
        }
      }
      record.email = email;
    }

    for (const key of TEXT_FIELDS) {
      const value = input[key];
      if (value === undefined) continue;
      const trimmed = value.trim();
      // Unchanged blanks are skipped rather than rewritten.
      if (!trimmed && !before[key]) continue;
      record[key] = trimmed || null;
    }

    if (Object.keys(record).length) await zite.attendees.update({ id: input.id, record });
    const after = await loadAttendee({ id: input.id });
    if (!after) throw new ZiteError('The changes were saved but could not be read back. Refresh to see them.', 'NOT_FOUND');
    return after;
  });

export type UpdateAttendeeInputType = NonNullable<Parameters<typeof updateAttendee>[0]>['data'];
