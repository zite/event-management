import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { identityFor } from '@project/shared/server/portal';
import { loadSponsorStaff } from '@project/shared/server/site-public';

const slide = z.object({ url: z.string(), filename: z.string() });

export const getPortal = signedInFn({
  method: 'GET',
  description: 'What the signed-in person is to the event: their ticket, speaker profile and sponsor company',
})
  .validator(z.object({}))
  .handler(async ({ context }) => {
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
  });

export type GetPortalOutputType = Awaited<ReturnType<typeof getPortal>>;
