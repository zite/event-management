import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { normalizeEmail, plural } from '@project/shared/format';
import { findCompTicket } from '@project/shared/server/readers';
import { registerAttendee } from '@project/shared/server/registration';
import { loadSponsorStaff, requireSponsorContact } from '@project/shared/server/site-public';
import { parseInput } from '@project/shared/server/site-input';

const Input = z.object({
  sponsorId: z.string().min(1),
  fullName: z.string().trim().min(2, 'Add their full name.').max(120),
  email: z.string().trim().email('Add a valid email address.').max(200),
  jobTitle: z.string().trim().max(120).optional(),
});

export const addSponsorStaff = signedInFn({
  method: 'POST',
  description: 'Give one of the sponsor’s staff passes to a colleague of the signed-in contact',
})
  .validator(Input)
  .handler(async ({ data: raw, context }) => {
    const input = parseInput(Input, raw);
    const sponsor = await requireSponsorContact(context.user.email, input.sponsorId);
    const staff = await loadSponsorStaff(sponsor.id);
    if (staff.length >= sponsor.staffPasses) {
      throw new ZiteError(`All ${plural(sponsor.staffPasses, 'staff pass', 'staff passes')} are in use. Remove someone first, or write to us for more.`, 'CONFLICT');
    }
    // registerAttendee's staff-facing duplicate message names the other
    // person's confirmation code, which is their key to the ticket page.
    const taken = await zite.sql({
      query: `SELECT a.id FROM "Attendees" a WHERE LOWER(a."email") = $1 AND a."status" <> 'Cancelled' LIMIT 1`,
      params: [normalizeEmail(input.email)],
    });
    if (taken.rows[0]) {
      throw new ZiteError('That person already has a ticket. Ask them to write to us and we’ll move it onto your sponsorship.', 'CONFLICT');
    }
    const ticket = await findCompTicket();
    if (!ticket) throw new ZiteError('Staff passes aren’t set up yet. Write to the event team and they’ll sort it out.', 'BAD_REQUEST');
    const { attendee } = await registerAttendee({
      source: 'Sponsor',
      sponsorId: sponsor.id,
      ticketTypeId: ticket.id,
      staffOverride: true,
      fullName: input.fullName,
      email: input.email,
      company: sponsor.companyName,
      jobTitle: input.jobTitle || null,
    });
    return { attendeeId: attendee.id, code: attendee.code, fullName: attendee.fullName };
  });

export type AddSponsorStaffInputType = NonNullable<Parameters<typeof addSponsorStaff>[0]>['data'];
