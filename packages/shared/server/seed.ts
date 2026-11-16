import { zite } from 'zitejs/db';
import { EVENT } from '../event';

/**
 * Demo data for a fresh install: one fictional summit, fully linked.
 * Idempotent: does nothing once any ticket type exists. Every address uses a
 * reserved .example domain, so nothing here can ever receive real email.
 */

const DAY = 24 * 3600 * 1000;
const now = () => Date.now();
const daysAgo = (d: number, hour = 10) => {
  const t = new Date(now() - d * DAY);
  t.setUTCHours(hour + 7, (d * 37) % 60, 0, 0);
  return t.toISOString();
};
const daysAhead = (d: number) => new Date(now() + d * DAY).toISOString().slice(0, 10);

/** "2027-05-13" + "09:30" → ISO in the event's UTC offset. */
const offset = EVENT.startsAt.slice(-6);
const day1 = EVENT.startsAt.slice(0, 10);
const day2 = EVENT.endsAt.slice(0, 10);
const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00${offset}`).toISOString();

const img = (id: string, w = 480, h = 480) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&crop=faces&q=80`;

const ROOMS = [
  { roomName: 'Main Stage', capacity: 600, floor: 'Ground floor', notes: 'Theater seating, two confidence monitors, live captions.', sortOrder: 1 },
  { roomName: 'The Loft', capacity: 180, floor: 'Mezzanine', notes: 'Cabaret seating. Clicker and lapel mics at the AV desk.', sortOrder: 2 },
  { roomName: 'Workshop Room A', capacity: 40, floor: 'Level 2', notes: 'Six tables of six, whiteboard walls.', sortOrder: 3 },
  { roomName: 'Workshop Room B', capacity: 40, floor: 'Level 2', notes: 'Six tables of six, one projector.', sortOrder: 4 },
];

// A function, not a constant: Workers report time 0 while a module loads, so
// dates computed at module scope would land in 1970.
const ticketSeed = () => [
  {
    ticketName: 'Early Bird',
    description: 'Full access to both days, meals and the Thursday party, at last year’s price.',
    price: 349,
    quantity: 20,
    salesStart: daysAgo(90),
    salesEnd: daysAgo(21),
    visibility: 'Public',
    sortOrder: 1,
  },
  {
    ticketName: 'General Admission',
    description: 'Every session on both days, breakfast and lunch, coffee all day and the Thursday party.',
    price: 499,
    quantity: 300,
    salesStart: daysAgo(90),
    salesEnd: EVENT.startsAt,
    visibility: 'Public',
    sortOrder: 2,
  },
  {
    ticketName: 'Workshop Pass',
    description: 'General Admission plus a seat in one hands-on workshop. Workshops are capped at 40 people.',
    price: 649,
    quantity: 8,
    salesStart: daysAgo(60),
    salesEnd: EVENT.startsAt,
    visibility: 'Public',
    sortOrder: 3,
  },
  {
    ticketName: 'Supporter',
    description: 'General Admission with reserved front-row seating and dinner with the speakers. Helps fund student tickets.',
    price: 899,
    quantity: 10,
    salesStart: daysAgo(90),
    salesEnd: EVENT.startsAt,
    visibility: 'Public',
    sortOrder: 4,
  },
  {
    ticketName: 'Student',
    description: 'For full-time students. Unlock it with the code from your school’s design or CS department.',
    price: 99,
    quantity: 25,
    salesStart: daysAgo(60),
    salesEnd: EVENT.startsAt,
    visibility: 'Hidden',
    sortOrder: 5,
  },
  {
    ticketName: 'Speaker & Sponsor Pass',
    description: 'Complimentary pass for speakers and sponsor booth staff. Issued by the team.',
    price: 0,
    quantity: 80,
    salesStart: null,
    salesEnd: null,
    visibility: 'Hidden',
    sortOrder: 9,
  },
];

const SPEAKERS = [
  {
    key: 'lena',
    fullName: 'Lena Marchetti',
    jobTitle: 'VP of Product',
    company: 'Tessellate',
    photo: '1494790108377-be9c29b29330',
    status: 'Confirmed',
    featured: true,
    bio: 'Lena leads product at Tessellate, where her teams ship to two million small businesses every week. Before that she built the first mobile team at Orchard Pay. She writes a monthly letter about product judgment that more than 30,000 people read.',
    arrival: at(day1, '07:00'),
    hotel: true,
    av: 'Clicker and a lapel mic. Will present from her own laptop over USB-C.',
    slides: true,
  },
  {
    key: 'marcus',
    fullName: 'Marcus Reyes',
    jobTitle: 'Staff Engineer',
    company: 'Driftwood',
    photo: '1507003211169-0a1dd7228f2d',
    status: 'Confirmed',
    featured: true,
    bio: 'Marcus has spent twelve years making slow software fast. At Driftwood he runs the platform group behind a booking engine that handles 40,000 requests a second, and he still reviews every performance regression himself.',
    arrival: at(day1, '06:30'),
    hotel: true,
    av: 'Needs HDMI and a monitor for live coding.',
    slides: false,
  },
  {
    key: 'freya',
    fullName: 'Freya Lindqvist',
    jobTitle: 'Design Director',
    company: 'Halcyon Health',
    photo: '1438761681033-6461ffad8d80',
    status: 'Confirmed',
    featured: true,
    bio: 'Freya directs design at Halcyon Health, where a team of 24 designers works on software used in 900 clinics. She cares about design systems that people adopt because they want to, not because they are told to.',
    arrival: at(day1, '07:30'),
    hotel: false,
    av: '',
    slides: true,
  },
  {
    key: 'richard',
    fullName: 'Richard Hale',
    jobTitle: 'Founder & CEO',
    company: 'Bramble',
    photo: '1472099645785-5658abf4ff4e',
    status: 'Confirmed',
    featured: false,
    bio: 'Richard started Bramble in a spare bedroom in 2014 and has written the product spec for every major release since. He believes most roadmaps fail on the second page.',
    arrival: null,
    hotel: true,
    av: 'Prefers a handheld mic.',
    slides: false,
  },
  {
    key: 'mei',
    fullName: 'Mei Tanaka',
    jobTitle: 'Head of Research',
    company: 'Loop Studio',
    photo: '1534528741775-53994a69daeb',
    status: 'Confirmed',
    featured: true,
    bio: 'Mei built the research practice at Loop Studio from zero to a team of nine. She has interviewed more than 2,000 customers and has opinions about every one of those calls.',
    arrival: at(day1, '08:00'),
    hotel: true,
    av: 'Will play two short video clips with audio.',
    slides: true,
  },
  {
    key: 'jonas',
    fullName: 'Jonas Becker',
    jobTitle: 'Engineering Manager',
    company: 'Kestrel',
    photo: '1599566150163-29194dcaad36',
    status: 'Confirmed',
    featured: false,
    bio: 'Jonas manages two infrastructure teams at Kestrel and runs the company’s incident review program. He thinks the best postmortems read like short stories.',
    arrival: at(day1, '07:00'),
    hotel: false,
    av: '',
    slides: false,
  },
  {
    key: 'elliot',
    fullName: 'Elliot Park',
    jobTitle: 'Principal Designer',
    company: 'Wayfare',
    photo: '1500648767791-00dcc994a43e',
    status: 'Confirmed',
    featured: false,
    bio: 'Elliot designs travel tools at Wayfare and teaches prototyping at the Portland Institute of Design. He has not used lorem ipsum since 2016.',
    arrival: at(day1, '08:00'),
    hotel: false,
    av: 'Workshop: needs power strips at every table.',
    slides: true,
  },
  {
    key: 'sofia',
    fullName: 'Sofia Alvarez',
    jobTitle: 'Product Lead',
    company: 'Waypoint',
    photo: null,
    status: 'Invited',
    featured: false,
    bio: '',
    arrival: null,
    hotel: false,
    av: '',
    slides: false,
  },
  {
    key: 'tom',
    fullName: 'Tom Whitaker',
    jobTitle: 'CTO',
    company: 'Gridline',
    photo: null,
    status: 'Declined',
    featured: false,
    bio: '',
    arrival: null,
    hotel: false,
    av: '',
    slides: false,
  },
] as const;

type SessionSeed = {
  title: string;
  description: string;
  day: string;
  start: string;
  end: string;
  room: number | null;
  track: string;
  type: string;
  speakers: string[];
  status?: 'Draft' | 'Published';
};

const SESSIONS: SessionSeed[] = [
  { title: 'Registration & breakfast', description: 'Pick up your badge, grab a coffee, and find your people. Breakfast is on the river terrace.', day: day1, start: '08:00', end: '09:00', room: null, track: 'General', type: 'Break', speakers: [] },
  { title: 'Opening keynote: The work behind the work', description: 'The parts of building products nobody puts in a launch post: the decisions not made, the meetings cancelled, the features cut. Lena on the invisible craft that separates good teams from great ones.', day: day1, start: '09:00', end: '09:45', room: 0, track: 'General', type: 'Keynote', speakers: ['lena'] },
  { title: 'Roadmaps are promises you can keep', description: 'Most roadmaps are wish lists in a nice font. Richard shows the one-page format Bramble has used for ten years, and how to say no to the CEO when the CEO is you.', day: day1, start: '10:00', end: '10:40', room: 0, track: 'Product', type: 'Talk', speakers: ['richard'] },
  { title: 'A design system nobody has to police', description: 'Adoption beats enforcement. How Halcyon Health got 24 designers and 140 engineers to choose the system, with real numbers on what changed.', day: day1, start: '10:00', end: '10:40', room: 1, track: 'Design', type: 'Talk', speakers: ['freya'] },
  { title: 'Workshop: Prototyping with real data', description: 'Bring a laptop. In two hours you will build a clickable prototype on top of a real dataset and test it with three strangers. Capped at 40 people.', day: day1, start: '10:00', end: '12:00', room: 2, track: 'Design', type: 'Workshop', speakers: ['elliot'] },
  { title: 'Coffee break', description: 'Fresh coffee from Ristretto Roasters on every floor.', day: day1, start: '10:40', end: '11:00', room: null, track: 'General', type: 'Break', speakers: [] },
  { title: 'Panel: Shipping weekly without burning out', description: 'Three teams that release every week talk about what it costs, what they protect, and the rituals they dropped.', day: day1, start: '11:00', end: '11:45', room: 0, track: 'Leadership', type: 'Panel', speakers: ['marcus', 'freya', 'richard'] },
  { title: 'The quiet power of a good changelog', description: 'A changelog is the cheapest marketing, support and onboarding you will ever write. Mei shares what two years of reading customer replies to release notes taught her.', day: day1, start: '11:00', end: '11:40', room: 1, track: 'Product', type: 'Talk', speakers: ['mei'] },
  { title: 'Lunch on the river terrace', description: 'Three hot dishes, a salad bar and plenty for every diet. Tables are themed by track if you want to keep the conversation going.', day: day1, start: '12:00', end: '13:00', room: null, track: 'General', type: 'Break', speakers: [] },
  { title: 'Incident reviews people want to attend', description: 'Postmortems that read like short stories, run in 30 minutes, and actually change what the team does next.', day: day1, start: '13:00', end: '13:40', room: 0, track: 'Engineering', type: 'Talk', speakers: ['jonas'] },
  { title: 'Workshop: Writing specs engineers love', description: 'Take a fuzzy idea from your own backlog and leave with a two-page spec your team will actually read.', day: day1, start: '13:30', end: '15:30', room: 3, track: 'Product', type: 'Workshop', speakers: ['richard'] },
  { title: 'Performance budgets for product teams', description: 'Speed is a feature with a budget. How Driftwood made performance a product decision instead of an engineering complaint.', day: day1, start: '14:00', end: '14:40', room: 0, track: 'Engineering', type: 'Talk', speakers: ['marcus'] },
  { title: 'Day one closing: Taste is a team sport', description: 'Taste is not a gift a few people have. It is a practice a team builds. Mei closes day one with the habits that get you there.', day: day1, start: '16:00', end: '16:45', room: 0, track: 'General', type: 'Keynote', speakers: ['mei'] },
  { title: 'Riverside party', description: 'Food trucks, a local band and the best view of the river in the city. Your badge gets you in.', day: day1, start: '18:00', end: '21:00', room: null, track: 'General', type: 'Networking', speakers: [] },
  { title: 'Breakfast', description: 'Coffee, pastries and a hot breakfast bar.', day: day2, start: '08:30', end: '09:00', room: null, track: 'General', type: 'Break', speakers: [] },
  { title: 'Morning keynote: Small teams, sharp tools', description: 'Why the most effective teams Jonas has worked with were small, slightly bored, and very picky about their tools.', day: day2, start: '09:00', end: '09:40', room: 0, track: 'General', type: 'Keynote', speakers: ['jonas'] },
  { title: 'Pricing is a product decision', description: 'Your pricing page is a product surface. How Tessellate rebuilt theirs and what happened to conversion and churn.', day: day2, start: '10:00', end: '10:40', room: 0, track: 'Product', type: 'Talk', speakers: ['lena'] },
  { title: 'Accessibility as a craft, not a checklist', description: 'Going past compliance: the small decisions that make software calm and usable for everyone.', day: day2, start: '10:00', end: '10:40', room: 1, track: 'Design', type: 'Talk', speakers: ['elliot'] },
  { title: 'Workshop: Facilitating better retros', description: 'Practice three retro formats on real team problems, and leave with a facilitation kit you can use on Monday.', day: day2, start: '10:00', end: '12:00', room: 2, track: 'Leadership', type: 'Workshop', speakers: ['jonas'] },
  { title: 'From monolith to modules, slowly', description: 'A five-year migration told honestly: what went well, what broke, and what Marcus would do differently.', day: day2, start: '11:00', end: '11:40', room: 0, track: 'Engineering', type: 'Talk', speakers: ['marcus'] },
  { title: 'Lunch', description: 'Lunch is served in the hall and on the terrace.', day: day2, start: '12:00', end: '13:00', room: null, track: 'General', type: 'Break', speakers: [] },
  { title: 'Panel: What good product leadership looks like', description: 'Three leaders on hiring, saying no, and building teams that make good decisions when you are not in the room.', day: day2, start: '13:00', end: '13:45', room: 0, track: 'Leadership', type: 'Panel', speakers: ['lena', 'richard', 'mei'] },
  { title: 'AI features people trust', description: 'Patterns for shipping AI features that users rely on instead of double-checking.', day: day2, start: '14:00', end: '14:40', room: 0, track: 'Product', type: 'Talk', speakers: ['sofia'], status: 'Draft' },
  { title: 'Lightning talks', description: 'Six five-minute talks from attendees. Submissions open a month before the event.', day: day2, start: '14:00', end: '14:40', room: 1, track: 'General', type: 'Talk', speakers: [], status: 'Draft' },
  { title: 'Designing for the second week', description: 'Onboarding gets all the attention. Freya on designing for the people who stayed.', day: day2, start: '15:00', end: '15:40', room: 0, track: 'Design', type: 'Talk', speakers: ['freya'] },
  { title: 'Closing remarks', description: 'Thank-yous, a few numbers, and next year’s dates.', day: day2, start: '16:00', end: '16:30', room: 0, track: 'General', type: 'Keynote', speakers: ['lena'] },
];

const SPONSORS = [
  { key: 'parcel', companyName: 'Parcel & Pine', tier: 'Platinum', amount: 40000, status: 'Paid', contactName: 'Hana Brooks', contactEmail: 'hana@parcelandpine.example', website: 'https://parcelandpine.example', boothNumber: 'P1', staffPasses: 6, description: 'Shipping and fulfillment software for independent brands. Parcel & Pine powers 18,000 online stores.' },
  { key: 'brightwell', companyName: 'Brightwell', tier: 'Gold', amount: 15000, status: 'Paid', contactName: 'Omar Haddad', contactEmail: 'omar@brightwell.example', website: 'https://brightwell.example', boothNumber: 'G2', staffPasses: 4, description: 'Product analytics that answers the question behind the question.' },
  { key: 'cobalt', companyName: 'Cobalt Mesa', tier: 'Gold', amount: 15000, status: 'Committed', contactName: 'Julia Novak', contactEmail: 'julia@cobaltmesa.example', website: 'https://cobaltmesa.example', boothNumber: 'G3', staffPasses: 4, description: 'Feature flags and experimentation for teams who ship every day.' },
  { key: 'fernhill', companyName: 'Fernhill', tier: 'Silver', amount: 7500, status: 'Committed', contactName: 'Sam Oduya', contactEmail: 'sam@fernhill.example', website: 'https://fernhill.example', boothNumber: 'S4', staffPasses: 2, description: 'Customer research repository and interview scheduling.' },
  { key: 'quietrobot', companyName: 'Quiet Robot', tier: 'Silver', amount: 7500, status: 'Prospect', contactName: 'Nina Petrova', contactEmail: 'nina@quietrobot.example', website: 'https://quietrobot.example', boothNumber: '', staffPasses: 2, description: 'Status pages and incident communication.' },
  { key: 'opentrail', companyName: 'Open Trail', tier: 'Community', amount: 1000, status: 'Paid', contactName: 'Diego Santos', contactEmail: 'diego@opentrail.example', website: 'https://opentrail.example', boothNumber: 'C1', staffPasses: 1, description: 'A nonprofit that teaches product skills to career changers in the Pacific Northwest.' },
  {
    key: 'sundial',
    companyName: 'Sundial',
    tier: 'Gold',
    amount: 15000,
    status: 'Prospect',
    contactName: 'Priya Desai',
    contactEmail: 'priya@sundial.example',
    website: 'https://sundial.example',
    boothNumber: '',
    staffPasses: 4,
    description: 'Scheduling infrastructure for product teams.',
    source: 'Website inquiry',
    inquiryMessage: 'We sponsored two design conferences this year and Fieldwork is the one our customers keep mentioning. Is a Gold package still open? We would love to host a lunch table.',
  },
];

const FIRST = ['Ava', 'Noah', 'Priya', 'Leo', 'Maya', 'Ethan', 'Zara', 'Samuel', 'Chloe', 'Arjun', 'Isla', 'Mateo', 'Nora', 'Felix', 'Hannah', 'Kai', 'Ruby', 'Omar', 'Grace', 'Theo', 'Amelia', 'Rafael', 'Ines', 'Caleb', 'Yuki', 'Daniel', 'Fatima', 'Lucas', 'Elena', 'Jamal', 'Clara', 'Henry', 'Aisha', 'Owen', 'Sienna', 'Victor', 'Leah', 'Ming', 'Rosa', 'Adrian', 'Tessa', 'Nikhil', 'Ivy', 'Gabriel', 'Mira', 'Hugo', 'Layla', 'Simon', 'Anika', 'Jude'];
const LAST = ['Nguyen', 'Bennett', 'Shah', 'Fischer', 'Romero', 'Walsh', 'Ahmed', 'Kowalski', 'Moreau', 'Iyer', 'Sullivan', 'Costa', 'Lindgren', 'Mensah', 'Park', 'Dubois', 'Okafor', 'Hughes', 'Rossi', 'Yamamoto', 'Carver', 'Silva', 'Brandt', 'Kim', 'Novak', 'Ortiz', 'Hartley', 'Banerjee', 'Quinn', 'Adeyemi'];
const COMPANIES = ['Rivet Works', 'Tidewater', 'Oakline', 'Lumen Ledger', 'Copperleaf', 'Northbeam', 'Saltmarsh', 'Plover', 'Hearth & Co', 'Basalt', 'Kitebird', 'Marigold Health', 'Tandem Freight', 'Glasshouse', 'Ridgeway Bank', 'Juniper Learning', 'Fathom', 'Sparrow Labs', 'Westgate Studio', 'Ember Mobility'];
const TITLES = ['Product Manager', 'Senior Product Designer', 'Software Engineer', 'Engineering Manager', 'Head of Product', 'UX Researcher', 'Staff Engineer', 'Design Lead', 'Product Director', 'Frontend Engineer', 'CTO', 'Product Operations Lead'];
const DIETS = ['Vegetarian', 'Vegan', 'Gluten-free', 'No nuts', 'Halal'];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

type AttendeeSeed = {
  ticket: string;
  status: 'Confirmed' | 'Waitlisted' | 'Cancelled';
  daysAgo: number;
  source: string;
  promo?: string;
  sponsor?: string;
  person?: { fullName: string; email: string; company: string; jobTitle: string };
};

function attendeePlan(): AttendeeSeed[] {
  const plan: AttendeeSeed[] = [];
  for (let i = 0; i < 20; i++) plan.push({ ticket: 'Early Bird', status: 'Confirmed', daysAgo: 85 - i * 3, source: 'Online' });
  for (let i = 0; i < 16; i++)
    plan.push({
      ticket: 'General Admission',
      status: i === 5 || i === 11 ? 'Cancelled' : 'Confirmed',
      daysAgo: Math.max(0, 20 - Math.round(i * 1.25)),
      source: i === 13 ? 'Manual' : 'Online',
      promo: i % 4 === 1 ? 'FRIENDS15' : undefined,
    });
  for (let i = 0; i < 11; i++) plan.push({ ticket: 'Workshop Pass', status: i < 8 ? 'Confirmed' : 'Waitlisted', daysAgo: Math.max(1, 40 - i * 3.5), source: 'Online' });
  for (let i = 0; i < 2; i++) plan.push({ ticket: 'Supporter', status: 'Confirmed', daysAgo: 50 - i * 22, source: 'Online' });
  for (let i = 0; i < 4; i++) plan.push({ ticket: 'Student', status: i === 2 ? 'Cancelled' : 'Confirmed', daysAgo: 30 - i * 7, source: 'Online', promo: 'STUDENT27' });
  plan.push({ ticket: 'General Admission', status: 'Confirmed', daysAgo: 12, source: 'Comp', promo: undefined });
  return plan;
}

export async function isSeeded(): Promise<boolean> {
  const { records } = await zite.ticketTypes.findAll({ limit: 1, fields: ['id'] });
  return records.length > 0;
}

export async function seedDemo(ownerUserId: string | null): Promise<{ created: number }> {
  if (await isSeeded()) return { created: 0 };
  let created = 0;

  const rooms = await zite.rooms.bulkCreate({ records: ROOMS });
  created += rooms.records.length;
  const roomId = (i: number) => rooms.records.find(r => r.roomName === ROOMS[i].roomName)?.id ?? null;

  const TICKETS = ticketSeed();
  const tickets = await zite.ticketTypes.bulkCreate({ records: TICKETS });
  created += tickets.records.length;
  const ticketId = (name: string) => tickets.records.find(t => t.ticketName === name)?.id ?? null;

  const promos = await zite.promoCodes.bulkCreate({
    records: [
      { code: 'STUDENT27', discountPercent: 0, maxUses: 25, active: true, ticketTypes: [ticketId('Student')].filter(Boolean) as string[], notes: 'Unlocks the hidden Student ticket. Shared with local universities.' },
      { code: 'FRIENDS15', discountPercent: 15, maxUses: 50, active: true, ticketTypes: [ticketId('General Admission'), ticketId('Workshop Pass')].filter(Boolean) as string[], notes: 'For speakers and sponsors to share with their networks.' },
      { code: 'TEAM20', discountPercent: 20, maxUses: 30, active: true, ticketTypes: [], notes: 'Groups of five or more from one company.' },
      { code: 'SUMMIT26', discountPercent: 25, maxUses: 100, active: false, ticketTypes: [], notes: 'Last year’s returning-attendee code. Retired.' },
    ],
  });
  created += promos.records.length;
  const promoId = (code: string) => promos.records.find(p => p.code === code)?.id ?? null;

  const speakers = await zite.speakers.bulkCreate({
    records: SPEAKERS.map(s => ({
      fullName: s.fullName,
      email: `${slug(s.fullName.split(' ')[0])}@${slug(s.company)}.example`,
      jobTitle: s.jobTitle,
      company: s.company,
      bio: s.bio || null,
      headshot: s.photo ? [{ url: img(s.photo), filename: `${slug(s.fullName)}.jpg` }] : null,
      linkedIn: s.status === 'Confirmed' ? `https://www.linkedin.com/in/${slug(s.fullName)}-example` : null,
      status: s.status,
      featured: s.featured,
      arrival: s.arrival,
      departure: s.arrival ? at(day2, '19:00') : null,
      needsHotel: s.hotel,
      avNeeds: s.av || null,
      slides: s.slides ? [{ url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1600&q=70', filename: `${slug(s.fullName)}-slides.jpg` }] : null,
      invitedAt: s.status === 'Declined' ? daysAgo(40) : daysAgo(s.status === 'Invited' ? 6 : 70),
      internalNotes: s.status === 'Declined' ? 'Conflict with a board meeting. Asked us to invite him next year.' : null,
    })),
  });
  created += speakers.records.length;
  const speakerId = (key: string) => {
    const s = SPEAKERS.find(x => x.key === key);
    return speakers.records.find(r => r.fullName === s?.fullName)?.id ?? null;
  };

  for (let i = 0; i < SESSIONS.length; i += 50) {
    const batch = SESSIONS.slice(i, i + 50);
    const res = await zite.sessions.bulkCreate({
      records: batch.map(s => ({
        sessionTitle: s.title,
        description: s.description,
        startsAt: at(s.day, s.start),
        endsAt: at(s.day, s.end),
        room: s.room === null ? null : ([roomId(s.room)].filter(Boolean) as string[]),
        track: s.track,
        type: s.type,
        speakers: s.speakers.map(speakerId).filter(Boolean) as string[],
        status: s.status ?? 'Published',
      })),
    });
    created += res.records.length;
  }

  const sponsors = await zite.sponsors.bulkCreate({
    records: SPONSORS.map(({ key: _key, ...s }) => ({ source: 'Outreach', ...s, invitedAt: s.status === 'Prospect' ? null : daysAgo(45) })),
  });
  created += sponsors.records.length;
  const sponsorId = (key: string) => {
    const s = SPONSORS.find(x => x.key === key);
    return sponsors.records.find(r => r.companyName === s?.companyName)?.id ?? null;
  };

  // Attendees: generated people, plus speakers and sponsor staff on comp passes.
  const plan = attendeePlan();
  for (const s of SPEAKERS.filter(x => x.status === 'Confirmed')) {
    plan.push({
      ticket: 'Speaker & Sponsor Pass',
      status: 'Confirmed',
      daysAgo: 60,
      source: 'Speaker',
      person: { fullName: s.fullName, email: `${slug(s.fullName.split(' ')[0])}@${slug(s.company)}.example`, company: s.company, jobTitle: s.jobTitle },
    });
  }
  const staff: [string, string, string][] = [
    ['parcel', 'Hana Brooks', 'Head of Partnerships'],
    ['parcel', 'Wes Carter', 'Solutions Engineer'],
    ['parcel', 'Lucía Ferrer', 'Developer Advocate'],
    ['brightwell', 'Omar Haddad', 'Events Lead'],
  ];
  for (const [key, fullName, jobTitle] of staff) {
    const sp = SPONSORS.find(x => x.key === key)!;
    plan.push({
      ticket: 'Speaker & Sponsor Pass',
      status: 'Confirmed',
      daysAgo: 30,
      source: 'Sponsor',
      sponsor: key,
      person: { fullName, email: `${slug(fullName.split(' ')[0])}@${sp.contactEmail.split('@')[1]}`, company: sp.companyName, jobTitle },
    });
  }

  const priceOf = (name: string) => TICKETS.find(t => t.ticketName === name)?.price ?? 0;
  const usedCodes = new Set<string>();
  const code = (i: number) => {
    const alphabet = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
    let c = '';
    let n = (i + 7) * 2654435761;
    for (let k = 0; k < 6; k++) {
      c += alphabet[Math.abs(n) % alphabet.length];
      n = Math.floor(n / alphabet.length) + k * 97 + i * 13;
    }
    while (usedCodes.has(c)) c = c.slice(1) + alphabet[(i + c.length) % alphabet.length];
    usedCodes.add(c);
    return `${EVENT.codePrefix}-${c}`;
  };

  const attendeeRecords = plan.map((p, i) => {
    const first = FIRST[(i * 7) % FIRST.length];
    const last = LAST[(i * 11 + 3) % LAST.length];
    const company = COMPANIES[(i * 3) % COMPANIES.length];
    const person = p.person ?? {
      fullName: `${first} ${last}`,
      email: `${slug(first)}.${slug(last)}@${slug(company)}.example`,
      company,
      jobTitle: TITLES[(i * 5) % TITLES.length],
    };
    const discount = p.promo === 'FRIENDS15' ? 0.15 : 0;
    const free = p.source === 'Comp' || p.source === 'Speaker' || p.source === 'Sponsor';
    const amountDue = free ? 0 : Math.round(priceOf(p.ticket) * (1 - discount) * 100) / 100;
    const paid = amountDue > 0 && p.status !== 'Waitlisted' && i % 4 !== 2;
    return {
      fullName: person.fullName,
      email: person.email,
      company: person.company,
      jobTitle: person.jobTitle,
      phone: i % 3 === 0 ? `+1 503 555 0${String(100 + i).slice(-3)}` : null,
      ticketType: [ticketId(p.ticket)].filter(Boolean) as string[],
      status: p.status,
      confirmationCode: code(i),
      promoCode: p.promo ? ([promoId(p.promo)].filter(Boolean) as string[]) : null,
      amountDue,
      paymentStatus: amountDue === 0 ? 'Free' : p.status === 'Cancelled' && paid ? 'Refunded' : paid ? 'Paid' : 'Unpaid',
      paymentReference: paid ? `INV-${1040 + i}` : null,
      source: p.source,
      sponsor: p.sponsor ? ([sponsorId(p.sponsor)].filter(Boolean) as string[]) : null,
      dietaryNeeds: i % 6 === 1 ? DIETS[i % DIETS.length] : null,
      registeredAt: daysAgo(p.daysAgo, 8 + (i % 10)),
      notes: p.source === 'Comp' ? 'Comp for the venue’s events manager.' : null,
    };
  });
  for (let i = 0; i < attendeeRecords.length; i += 100) {
    const res = await zite.attendees.bulkCreate({ records: attendeeRecords.slice(i, i + 100) });
    created += res.records.length;
  }

  const tasks = await zite.tasks.bulkCreate({
    records: [
      { task: 'Sign the venue contract addendum for the terrace', status: 'Done', category: 'Venue', priority: 'High', dueDate: daysAhead(-20) },
      { task: 'Confirm catering headcount and dietary totals', status: 'In Progress', category: 'Logistics', priority: 'High', dueDate: daysAhead(5), notes: 'Pull dietary needs from the attendee list the week before.' },
      { task: 'Collect headshots and bios from all speakers', status: 'In Progress', category: 'Program', priority: 'High', dueDate: daysAhead(9) },
      { task: 'Publish the full agenda', status: 'Done', category: 'Program', priority: 'Medium', dueDate: daysAhead(-8) },
      { task: 'Order badges and lanyards', status: 'To Do', category: 'Logistics', priority: 'Medium', dueDate: daysAhead(21) },
      { task: 'Send sponsor booth load-in instructions', status: 'To Do', category: 'Sponsors', priority: 'Medium', dueDate: daysAhead(14) },
      { task: 'Follow up with Quiet Robot on Silver package', status: 'To Do', category: 'Sponsors', priority: 'High', dueDate: daysAhead(-2) },
      { task: 'Book the photographer for both days', status: 'Done', category: 'Marketing', priority: 'Low', dueDate: daysAhead(-15) },
      { task: 'Draft the two-days-out reminder email', status: 'To Do', category: 'Registration', priority: 'Low', dueDate: daysAhead(30) },
      { task: 'Schedule social posts for each speaker', status: 'In Progress', category: 'Marketing', priority: 'Medium', dueDate: daysAhead(3) },
      { task: 'Brief door staff on check-in and walk-ins', status: 'To Do', category: 'Registration', priority: 'Medium', dueDate: daysAhead(40) },
      { task: 'Arrange the speaker dinner on Wednesday night', status: 'To Do', category: 'Program', priority: 'Low', dueDate: daysAhead(35) },
    ].map((t, i) => (ownerUserId && i % 3 !== 2 ? { ...t, owner: [ownerUserId] } : t)),
  });
  created += tasks.records.length;

  const budget = await zite.budgetItems.bulkCreate({
    records: [
      { item: 'Harbor Hall rental, two days', category: 'Venue', vendor: 'Harbor Hall', planned: 38000, actual: 38000, status: 'Paid', dueDate: daysAhead(-30) },
      { item: 'Breakfast, lunch and coffee service', category: 'Catering', vendor: 'Riverbend Catering', planned: 26400, actual: 24950, status: 'Committed', dueDate: daysAhead(30) },
      { item: 'Stage, sound, lighting and captions', category: 'AV & Production', vendor: 'Brightline AV', planned: 14000, actual: 15200, status: 'Committed', dueDate: daysAhead(25), notes: 'Over plan: added live captions for the Loft.' },
      { item: 'Speaker flights and hotels', category: 'Travel', vendor: 'Various', planned: 9600, actual: 6240, status: 'Committed', dueDate: daysAhead(20) },
      { item: 'Social ads and newsletter sponsorships', category: 'Marketing', vendor: 'Various', planned: 6000, actual: 4180, status: 'Paid', dueDate: daysAhead(-5) },
      { item: 'Tote bags, stickers and notebooks', category: 'Swag', vendor: 'Good Goods Print', planned: 4500, actual: 0, status: 'Estimated', dueDate: daysAhead(28) },
      { item: 'Door staff and registration desk', category: 'Staffing', vendor: 'Rose City Events', planned: 5200, actual: 0, status: 'Estimated', dueDate: daysAhead(45) },
      { item: 'Event photography, both days', category: 'Other', vendor: 'Juno Park Photo', planned: 3200, actual: 3200, status: 'Committed', dueDate: daysAhead(45) },
      { item: 'Signage and wayfinding', category: 'Marketing', vendor: 'Good Goods Print', planned: 1800, actual: 0, status: 'Estimated', dueDate: daysAhead(30) },
      { item: 'Event liability insurance', category: 'Other', vendor: 'Cascade Mutual', planned: 1200, actual: 1150, status: 'Paid', dueDate: daysAhead(-25) },
    ],
  });
  created += budget.records.length;

  const messages = await zite.messages.bulkCreate({
    records: [
      { subject: 'The full agenda is live', body: 'Twenty-six sessions across four rooms. Have a look and start planning your two days.', kind: 'Announcement', audience: 'All confirmed attendees', recipients: 41, sentAt: daysAgo(8, 9), sentBy: 'The Fieldwork team' },
      { subject: 'Your speaker portal for Fieldwork 2027', body: 'Speaker portal invitation.', kind: 'Speaker Invite', audience: 'Speakers: 7 confirmed', recipients: 7, sentAt: daysAgo(30, 11), sentBy: 'The Fieldwork team' },
      { subject: 'Parcel & Pine × Fieldwork 2027: your sponsor portal', body: 'Sponsor portal invitation.', kind: 'Sponsor Invite', audience: 'Sponsor: Parcel & Pine', recipients: 1, sentAt: daysAgo(28, 14), sentBy: 'The Fieldwork team' },
    ],
  });
  created += messages.records.length;

  return { created };
}
