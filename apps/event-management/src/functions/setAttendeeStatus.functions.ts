import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { firstName } from '@project/shared/format';
import { attendeeRowSchema, parseInput, staffName } from '@project/shared/server/people-schemas';
import { loadAttendee } from '@project/shared/server/readers';
import { cancelAttendee, confirmFromWaitlist } from '@project/shared/server/registration';

const inputSchema = z.object({
  id: z.string().min(1),
  action: z.enum(['cancel', 'confirm', 'checkIn', 'undoCheckIn']),
});

export const setAttendeeStatus = signedInFn({
  method: 'POST',
  description: 'Cancels, confirms from the waitlist, checks in or undoes the check-in of one attendee',
})
  .validator(inputSchema)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(inputSchema, raw);
    const before = await loadAttendee({ id: input.id });
    if (!before) throw new ZiteError('This attendee no longer exists. They may have been deleted.', 'NOT_FOUND');
    const name = firstName(before.fullName) || 'This attendee';

    const reload = async () => {
      const after = await loadAttendee({ id: input.id });
      if (!after) throw new ZiteError('The change was saved but could not be read back. Refresh to see it.', 'NOT_FOUND');
      return after;
    };

    switch (input.action) {
      case 'cancel': {
        const { promoted } = await cancelAttendee(input.id);
        return { attendee: await reload(), promoted };
      }
      case 'confirm': {
        if (before.status === 'Confirmed') return { attendee: before, promoted: null };
        if (before.status === 'Cancelled') {
          throw new ZiteError(`${name}’s registration is cancelled. Add them again to give them a seat.`, 'BAD_REQUEST');
        }
        await confirmFromWaitlist(input.id);
        return { attendee: await reload(), promoted: null };
      }
      case 'checkIn': {
        if (before.status !== 'Confirmed') {
          throw new ZiteError(
            before.status === 'Waitlisted'
              ? `${name} is on the waitlist. Move them to confirmed before checking them in.`
              : `${name}’s registration is cancelled, so they can’t be checked in.`,
            'BAD_REQUEST',
          );
        }
        if (before.checkedInAt) return { attendee: before, promoted: null };
        await zite.attendees.update({
          id: input.id,
          record: { checkedInAt: new Date().toISOString(), checkedInBy: staffName(context.user) },
        });
        return { attendee: await reload(), promoted: null };
      }
      case 'undoCheckIn': {
        if (!before.checkedInAt) return { attendee: before, promoted: null };
        await zite.attendees.update({ id: input.id, record: { checkedInAt: null, checkedInBy: null } });
        return { attendee: await reload(), promoted: null };
      }
    }
  });

export type SetAttendeeStatusInputType = NonNullable<Parameters<typeof setAttendeeStatus>[0]>['data'];
