/**
 * The event this workspace runs. Edit this file to make the template yours:
 * every app (site, admin, check-in) and every email reads from it.
 *
 * Ticket prices, capacity and sales windows are not here: they live in the
 * Ticket Types table so the team can change them without a code change.
 */

export type FaqItem = { question: string; answer: string };
export type SponsorPackage = {
  /** Must match a Tier option in the Sponsors table. */
  tier: 'Platinum' | 'Gold' | 'Silver' | 'Community';
  price: number;
  /** How many sponsors this tier takes. Committed and Paid sponsors use a spot. */
  spots: number;
  passes: number;
  booth: string;
  summary: string;
  benefits: string[];
};
export type Hotel = { name: string; note: string; distance: string; url?: string };

export const EVENT = {
  name: 'Fieldwork 2027',
  shortName: 'Fieldwork',
  /** Two letters for the event mark and favicon. */
  monogram: 'FW',
  /** Prefix for confirmation codes, e.g. FW-7K3Q9M. */
  codePrefix: 'FW',
  tagline: 'Two days on the craft of building products.',
  description:
    'Fieldwork is a gathering for the people who make software people love: product managers, designers and engineers trading what actually worked. Thirty-odd sessions, four rooms, no sales pitches, and long breaks on purpose.',
  /** ISO timestamps with the venue's UTC offset. */
  startsAt: '2027-05-13T09:00:00-07:00',
  endsAt: '2027-05-14T17:30:00-07:00',
  doorsOpen: '8:00 AM',
  timezone: 'America/Los_Angeles',
  timezoneLabel: 'PT',
  venue: {
    name: 'Harbor Hall',
    address: '1120 NW Front Avenue',
    city: 'Portland, Oregon 97209',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=1120+NW+Front+Avenue+Portland+OR',
    gettingThere:
      'Harbor Hall sits on the river in the Pearl District. The NS Line streetcar stops two blocks away at NW 11th & Northrup, and the airport MAX Red Line connects downtown in 38 minutes.',
    parking: 'The Riverside garage across the street has 400 spaces. Bike valet is free all weekend at the north entrance.',
    accessibility:
      'Every room is step-free, with reserved seating up front and live captions on the main stage. Quiet rooms are on the mezzanine. Write to us with anything else you need.',
    hotels: [
      { name: 'The Larkspur', note: 'Event rate: $219/night with code FIELDWORK', distance: '4 min walk' },
      { name: 'Pearl Street Inn', note: 'Small and quiet, with a good breakfast', distance: '9 min walk' },
      { name: 'Riverline Hotel', note: 'Rooftop bar for the Thursday after-party', distance: '12 min walk' },
    ] as Hotel[],
  },
  organizer: {
    name: 'The Fieldwork team',
    email: 'hello@fieldwork.example',
  },
  /**
   * The public site's address. Leave empty to use the Event Site's default
   * zite.so address; set it when you add a custom domain.
   */
  siteUrl: '',
  sponsorship: {
    headline: 'Put your team in the room with 600 people who build products.',
    intro:
      'Fieldwork sponsors are part of the event, not an ad break. Every package includes passes, a place on the site and in the program, and time with attendees who choose the tools their teams use.',
    audience: [
      { value: '600', label: 'attendees over two days' },
      { value: '72%', label: 'lead or manage a product team' },
      { value: '41%', label: 'from companies of 50–500 people' },
    ],
    packages: [
      {
        tier: 'Platinum',
        price: 40000,
        spots: 1,
        passes: 6,
        booth: 'Premium 6 × 3 m booth beside the main stage',
        summary: 'The presenting sponsor. One per event.',
        benefits: [
          'Logo on the main stage, badges and the event site header',
          'A 15-minute talk slot on the main stage',
          'Host the Thursday evening party',
          'Pre-event email to all attendees',
        ],
      },
      {
        tier: 'Gold',
        price: 15000,
        spots: 3,
        passes: 4,
        booth: '3 × 3 m booth in the main hall',
        summary: 'High visibility and a host role in the program.',
        benefits: ['Logo on the site, signage and session screens', 'Host a breakout session or lunch table', 'Mention in two attendee emails'],
      },
      {
        tier: 'Silver',
        price: 7500,
        spots: 6,
        passes: 2,
        booth: 'Table in the coffee lounge',
        summary: 'A friendly table where the coffee is.',
        benefits: ['Logo on the site and signage', 'Listing in the printed program'],
      },
      {
        tier: 'Community',
        price: 1000,
        spots: 10,
        passes: 1,
        booth: 'Shared community table',
        summary: 'For nonprofits, meetups and open-source projects.',
        benefits: ['Logo on the site', 'A seat at the shared community table'],
      },
    ] as SponsorPackage[],
  },
  faq: [
    {
      question: 'Who is Fieldwork for?',
      answer:
        'Product managers, designers, engineers and the people who lead them. Most attendees work on software teams of 10 to 200 people. If you ship things, you will feel at home.',
    },
    {
      question: 'What does my ticket include?',
      answer:
        'Every session on both days, breakfast and lunch, coffee all day, and the Thursday evening party. Workshop Pass holders also get a seat in one hands-on workshop.',
    },
    {
      question: 'Can I transfer my ticket?',
      answer:
        'Yes. Write to us from the email you registered with and tell us who is coming instead. Transfers are free until the day before the event.',
    },
    {
      question: 'What if I need to cancel?',
      answer:
        'Use the link in your confirmation email to cancel. Your seat goes straight to the next person on the waitlist, so please let us know as early as you can.',
    },
    {
      question: 'Will talks be recorded?',
      answer:
        'Main-stage talks are recorded and shared with attendees two weeks after the event. Workshops and panels are not recorded, so people can speak freely.',
    },
    {
      question: 'Is there a code of conduct?',
      answer:
        'Yes. Fieldwork is a harassment-free event for everyone. Staff wear orange lanyards and are always reachable at the registration desk.',
    },
  ] as FaqItem[],
};

/** One entry per calendar day of the event, as YYYY-MM-DD in the event's time zone. */
export function eventDays(): string[] {
  const days: string[] = [];
  const start = new Date(EVENT.startsAt);
  const end = new Date(EVENT.endsAt);
  for (let t = start.getTime(); t <= end.getTime() + 1; t += 24 * 3600 * 1000) {
    days.push(dayKey(new Date(t).toISOString()));
  }
  return Array.from(new Set(days));
}

/** YYYY-MM-DD for an instant, in the event's time zone. */
export function dayKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EVENT.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export type EventPhase = 'upcoming' | 'live' | 'over';

export function eventPhase(now: Date = new Date()): EventPhase {
  if (now.getTime() < new Date(EVENT.startsAt).getTime() - 3 * 3600 * 1000) return 'upcoming';
  if (now.getTime() > new Date(EVENT.endsAt).getTime()) return 'over';
  return 'live';
}

export function daysUntilEvent(now: Date = new Date()): number {
  const ms = new Date(EVENT.startsAt).getTime() - now.getTime();
  return Math.max(0, Math.ceil(ms / (24 * 3600 * 1000)));
}

/** "May 13–14, 2027" */
export function eventDateRange(): string {
  const start = new Date(EVENT.startsAt);
  const end = new Date(EVENT.endsAt);
  const tz = EVENT.timezone;
  const month = (d: Date) => d.toLocaleString('en-US', { month: 'long', timeZone: tz });
  const day = (d: Date) => d.toLocaleString('en-US', { day: 'numeric', timeZone: tz });
  const year = (d: Date) => d.toLocaleString('en-US', { year: 'numeric', timeZone: tz });
  if (dayKey(EVENT.startsAt) === dayKey(EVENT.endsAt)) return `${month(start)} ${day(start)}, ${year(start)}`;
  if (month(start) === month(end)) return `${month(start)} ${day(start)}–${day(end)}, ${year(end)}`;
  return `${month(start)} ${day(start)} – ${month(end)} ${day(end)}, ${year(end)}`;
}

/** "May 13–14" without the year, for tight spots. */
export function eventDateRangeShort(): string {
  return eventDateRange().replace(/, \d{4}$/, '');
}
