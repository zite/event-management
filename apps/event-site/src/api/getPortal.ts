import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { identityFor } from '@project/shared/server/portal';
import { loadSponsorStaff } from '@project/shared/server/site-public';

const slide = z.object({ url: z.string(), filename: z.string() });

export default createEndpoint({
  description: 'What the signed-in person is to the event: their ticket, speaker profile and sponsor company',
  authenticated: true,
  inputSchema: z.object({}),
  outputSchema: z.object({
    email: z.string(),
    name: z.string(),
    attendee: z
      .object({
        code: z.string(),
        fullName: z.string(),
        company: z.string(),
        ticketName: z.string(),
        status: z.enum(['Confirmed', 'Waitlisted', 'Cancelled']),
        checkedIn: z.boolean(),
        amountDue: z.number(),
        paymentStatus: z.string().nullable(),
      })
      .nullable(),
    speaker: z
      .object({
        id: z.string(),
        fullName: z.string(),
        jobTitle: z.string(),
        company: z.string(),
        bio: z.string(),
        headshot: z.string().nullable(),
        linkedIn: z.string(),
        arrival: z.string().nullable(),
        departure: z.string().nullable(),
        needsHotel: z.boolean(),
        avNeeds: z.string(),
        slides: z.array(slide),
        missing: z.array(z.string()),
        sessions: z.array(z.object({ id: z.string(), title: z.string(), startsAt: z.string().nullable(), endsAt: z.string().nullable(), roomName: z.string().nullable(), status: z.string() })),
      })
      .nullable(),
    sponsors: z.array(
      z.object({
        id: z.string(),
        companyName: z.string(),
        tier: z.string().nullable(),
        logo: z.string().nullable(),
        website: z.string(),
        description: z.string(),
        boothNumber: z.string(),
        staffPasses: z.number(),
        staff: z.array(
          z.object({
            attendeeId: z.string(),
            fullName: z.string(),
            email: z.string(),
            jobTitle: z.string(),
            code: z.string(),
            status: z.string(),
            checkedIn: z.boolean(),
          }),
        ),
      }),
    ),
  }),
  execute: async ({ context }) => {
    const me = await identityFor(context.user.email);
    const sponsors = await Promise.all(
      me.sponsors.map(async s => ({
        id: s.id,
        companyName: s.companyName,
        tier: s.tier,
        logo: s.logo,
        website: s.website,
        description: s.description,
        boothNumber: s.boothNumber,
        staffPasses: s.staffPasses,
        staff: await loadSponsorStaff(s.id),
      })),
    );
    const a = me.attendee;
    const sp = me.speaker;
    const name = sp?.fullName || a?.fullName || me.sponsors[0]?.contactName || '';
    return {
      email: me.email,
      name,
      attendee: a
        ? {
            code: a.code,
            fullName: a.fullName,
            company: a.company,
            ticketName: a.ticketName ?? 'Ticket',
            status: a.status,
            checkedIn: !!a.checkedInAt,
            amountDue: a.amountDue,
            paymentStatus: a.paymentStatus,
          }
        : null,
      speaker: sp
        ? {
            id: sp.id,
            fullName: sp.fullName,
            jobTitle: sp.jobTitle,
            company: sp.company,
            bio: sp.bio,
            headshot: sp.headshot,
            linkedIn: sp.linkedIn,
            arrival: sp.arrival,
            departure: sp.departure,
            needsHotel: sp.needsHotel,
            avNeeds: sp.avNeeds,
            slides: sp.slides,
            missing: sp.missing,
            sessions: sp.sessions,
          }
        : null,
      sponsors,
    };
  },
});
