import { Email } from 'zitejs/email';
import { EVENT, eventDateRange } from '../event';
import { EMAIL_RE, firstName, fmtMoney, fmtTimeRange, fmtLongDay } from '../format';
import { agendaUrl, portalUrl, siteUrl, ticketUrl } from './site';

/**
 * Outbound email for every app. `send` never throws: it reports whether the
 * message went out, so one bad address can't fail a registration.
 *
 * Reserved demo domains (example.com, *.example, *.test) are never sent to,
 * so the seeded attendees, speakers and sponsors never receive real mail.
 */

const RESERVED = /(^|[.@])(example\.(com|org|net)|[a-z0-9-]+\.example|[a-z0-9-]+\.test|[a-z0-9-]+\.invalid|localhost)$/i;

export function isDeliverable(address: string | null | undefined): boolean {
  const a = (address ?? '').trim();
  return EMAIL_RE.test(a) && !RESERVED.test(a);
}

type Block =
  | { type: 'text'; content: string }
  | { type: 'button'; label: string; href: string; alignment?: 'left' | 'center' | 'right' }
  | { type: 'divider' }
  | { type: 'spacer'; height: number };

export type Letter = {
  subject: string;
  paragraphs: string[];
  button?: { label: string; href: string } | null;
  after?: string[];
};

export type SendResult = { sent: boolean; reason: string | null };

const paragraphsToBlocks = (ps: string[]): Block[] => ps.filter(Boolean).map(content => ({ type: 'text' as const, content }));

const footer = () =>
  `${EVENT.name} · ${eventDateRange()} · ${EVENT.venue.name}, ${EVENT.venue.address}, ${EVENT.venue.city}\nQuestions? Write to ${EVENT.organizer.email}.`;

export async function send(to: string, letter: Letter): Promise<SendResult> {
  const address = to.trim();
  if (!EMAIL_RE.test(address)) return { sent: false, reason: 'The address isn’t a valid email' };
  if (!isDeliverable(address)) return { sent: false, reason: 'Demo address: recorded, not delivered' };

  const body: Block[] = paragraphsToBlocks(letter.paragraphs);
  const href = letter.button?.href ?? '';
  if (letter.button && /^https:\/\//.test(href)) {
    body.push({ type: 'spacer', height: 4 }, { type: 'button', label: letter.button.label, href, alignment: 'left' });
  }
  if (letter.after?.length) body.push({ type: 'spacer', height: 4 }, ...paragraphsToBlocks(letter.after));
  body.push({ type: 'divider' }, { type: 'text', content: footer() });

  try {
    await Email.send({
      to: address,
      subject: letter.subject.slice(0, 200),
      body: body as never,
      ...(isDeliverable(EVENT.organizer.email) ? { replyTo: EVENT.organizer.email } : {}),
    });
    return { sent: true, reason: null };
  } catch (error) {
    console.error('Email failed', error);
    return { sent: false, reason: error instanceof Error ? error.message : 'The email service refused the message' };
  }
}

/** Send one letter to many people, a few at a time. */
export async function sendMany(items: { to: string; letter: Letter }[]): Promise<{ sent: number; skipped: number }> {
  let sent = 0;
  let skipped = 0;
  for (let i = 0; i < items.length; i += 8) {
    const results = await Promise.all(items.slice(i, i + 8).map(it => send(it.to, it.letter)));
    for (const r of results) r.sent ? sent++ : skipped++;
  }
  return { sent, skipped };
}

type AttendeeLike = { fullName: string; code: string; ticketName: string; amountDue?: number; paymentStatus?: string | null };

const whereWhen = () => `${eventDateRange()} at ${EVENT.venue.name}, ${EVENT.venue.address}, ${EVENT.venue.city}. Doors open at ${EVENT.doorsOpen}.`;

export const letters = {
  confirmation(a: AttendeeLike): Letter {
    const owes = a.paymentStatus === 'Unpaid' && (a.amountDue ?? 0) > 0;
    return {
      subject: `You’re in: ${EVENT.name}`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `Your ${a.ticketName} ticket for ${EVENT.name} is confirmed. ${whereWhen()}`,
        `Your confirmation code is ${a.code}. Show the QR code on your ticket at the door and you’ll be inside in seconds.`,
        owes ? `Amount due: ${fmtMoney(a.amountDue)}. We’ll send payment details separately.` : '',
      ],
      button: { label: 'View your ticket', href: ticketUrl(a.code) },
      after: [`Need to cancel? Use the link on your ticket page and your seat goes to the next person on the waitlist.`],
    };
  },

  waitlisted(a: AttendeeLike): Letter {
    return {
      subject: `You’re on the waitlist for ${EVENT.name}`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `${a.ticketName} is sold out right now, so we’ve added you to the waitlist. Seats open up more often than you’d think.`,
        `If one opens, it goes to the next person in line and we’ll email you the moment it’s yours. Your reference is ${a.code}.`,
      ],
      button: { label: 'Check your status', href: ticketUrl(a.code) },
    };
  },

  promoted(a: AttendeeLike): Letter {
    return {
      subject: `A seat opened up: you’re going to ${EVENT.name}`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `Good news: a ${a.ticketName} seat opened up and it’s yours. ${whereWhen()}`,
        `Your confirmation code is ${a.code}.`,
      ],
      button: { label: 'View your ticket', href: ticketUrl(a.code) },
    };
  },

  cancelled(a: AttendeeLike): Letter {
    return {
      subject: `Your ${EVENT.name} registration is cancelled`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `We’ve cancelled your ${a.ticketName} registration (${a.code}). Thanks for letting us know: your seat goes to someone on the waitlist.`,
        `Changed your mind? You can register again while tickets are available.`,
      ],
      button: { label: 'See tickets', href: `${siteUrl()}/register` },
    };
  },

  reminder(a: AttendeeLike & { daysToGo: number }): Letter {
    const when = a.daysToGo <= 0 ? 'today' : a.daysToGo === 1 ? 'tomorrow' : `in ${a.daysToGo} days`;
    return {
      subject: `${EVENT.shortName} starts ${when}`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `${EVENT.name} starts ${when}. ${whereWhen()}`,
        `Have your QR code ready at the door (code ${a.code}). Plan your days on the agenda before you arrive.`,
      ],
      button: { label: 'Open your ticket', href: ticketUrl(a.code) },
      after: [`Agenda: ${agendaUrl()}`],
    };
  },

  speakerInvite(s: { fullName: string; sessions: { title: string; startsAt: string | null; endsAt: string | null }[] }): Letter {
    const lines = s.sessions
      .filter(x => x.startsAt)
      .map(x => `${x.title} · ${fmtLongDay(x.startsAt)}, ${fmtTimeRange(x.startsAt, x.endsAt)} ${EVENT.timezoneLabel}`);
    return {
      subject: `Your speaker portal for ${EVENT.name}`,
      paragraphs: [
        `Hi ${firstName(s.fullName)},`,
        `We’re so glad you’re speaking at ${EVENT.name}, ${eventDateRange()}.`,
        lines.length ? `You’re on the agenda for:\n${lines.join('\n')}` : '',
        `Your speaker portal is where you add your bio and headshot, tell us about travel and AV, and upload slides. Sign in with this email address.`,
      ],
      button: { label: 'Open the speaker portal', href: portalUrl() },
    };
  },

  sponsorInvite(s: { contactName: string; companyName: string; tier: string | null; passes: number }): Letter {
    return {
      subject: `${s.companyName} × ${EVENT.name}: your sponsor portal`,
      paragraphs: [
        `Hi ${firstName(s.contactName)},`,
        `Thank you for sponsoring ${EVENT.name}${s.tier ? ` as a ${s.tier} sponsor` : ''}.`,
        `In your sponsor portal you can update ${s.companyName}’s logo and description and register your booth staff${s.passes ? ` (${s.passes} passes included)` : ''}. Sign in with this email address.`,
      ],
      button: { label: 'Open the sponsor portal', href: portalUrl() },
    };
  },

  announcement(a: { fullName: string; code: string | null; subject: string; body: string }): Letter {
    return {
      subject: a.subject,
      paragraphs: [`Hi ${firstName(a.fullName)},`, ...a.body.replace(/\r\n/g, '\n').split(/\n{2,}/).map(p => p.trim())],
      button: a.code ? { label: 'View your ticket', href: ticketUrl(a.code) } : null,
    };
  },

  sponsorInquiryReceived(s: { contactName: string; companyName: string; tier: string }): Letter {
    return {
      subject: `Thanks for your interest in sponsoring ${EVENT.name}`,
      paragraphs: [
        `Hi ${firstName(s.contactName)},`,
        `Thank you for your interest in sponsoring ${EVENT.name} as a ${s.tier} sponsor. We’ve got your inquiry for ${s.companyName}.`,
        `Someone from the team will reply within two working days with availability and next steps.`,
      ],
      button: { label: 'See the sponsorship packages', href: `${siteUrl()}/sponsor` },
    };
  },

  sponsorInquiryAlert(s: { contactName: string; contactEmail: string; companyName: string; tier: string; price: number; message: string }): Letter {
    return {
      subject: `New sponsor inquiry: ${s.companyName} (${s.tier})`,
      paragraphs: [
        `${s.contactName} (${s.contactEmail}) asked about the ${s.tier} package (${fmtMoney(s.price)}) for ${s.companyName}.`,
        s.message ? `Their note:\n${s.message}` : '',
        `They’re on the Sponsors board as a Prospect.`,
      ],
    };
  },

  feedbackRequest(a: { fullName: string; code: string }): Letter {
    return {
      subject: `How was ${EVENT.shortName}?`,
      paragraphs: [
        `Hi ${firstName(a.fullName)},`,
        `Thank you for coming to ${EVENT.name}. We read every response, and two minutes from you shapes next year’s program.`,
      ],
      button: { label: 'Share your feedback', href: `${ticketUrl(a.code)}#feedback` },
    };
  },
};
