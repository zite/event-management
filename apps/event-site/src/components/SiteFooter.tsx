import { ArrowUpRight } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { EVENT, eventDateRange } from '@project/shared/event';
import { EventMark } from '@project/shared/ui';
import { Container } from './Section';

const COLUMNS = [
  {
    title: 'Program',
    links: [
      { to: '/agenda', label: 'Agenda' },
      { to: '/speakers', label: 'Speakers' },
      { to: '/venue', label: 'Venue' },
      { to: '/faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Take part',
    links: [
      { to: '/register', label: 'Register' },
      { to: '/portal', label: 'My ticket' },
      { to: '/sponsors', label: 'Sponsors' },
      { to: '/sponsor', label: 'Become a sponsor' },
    ],
  },
];

export function SiteFooter() {
  const year = new Date(EVENT.startsAt).getFullYear();
  return (
    <footer className="print-hide mt-auto border-t border-line">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-12 py-16 sm:py-20 lg:grid-cols-12">
        <div className="col-span-2 lg:col-span-5">
          <Link to="/" className="inline-flex items-center gap-3 rounded-md">
            <EventMark size="lg" />
            <span className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">{EVENT.name}</span>
          </Link>
          <p className="mt-5 max-w-sm text-body text-ink-2">{EVENT.tagline}</p>
          <p className="mt-6 text-ui font-semibold text-ink">{eventDateRange()}</p>
          <p className="text-ui text-ink-2">
            {EVENT.venue.name}, {EVENT.venue.address}, {EVENT.venue.city}
          </p>
        </div>

        {COLUMNS.map(col => (
          <nav key={col.title} aria-label={col.title} className="lg:col-span-2">
            <h2 className="text-micro uppercase text-ink-3">{col.title}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {col.links.map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-ui text-ink-2 transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="col-span-2 lg:col-span-3">
          <h2 className="text-micro uppercase text-ink-3">Contact</h2>
          <p className="mt-4 text-ui text-ink-2">{EVENT.organizer.name}</p>
          <a href={`mailto:${EVENT.organizer.email}`} className="mt-1 inline-block text-ui font-semibold text-accent underline-offset-4 hover:underline">
            {EVENT.organizer.email}
          </a>
          <a
            href={EVENT.venue.mapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex items-center gap-1 text-ui text-ink-2 transition-colors hover:text-ink"
          >
            Open the venue in Maps
            <ArrowUpRight size={14} />
          </a>
        </div>
      </Container>

      <div className="overflow-hidden" aria-hidden>
        <Container>
          <div className="select-none whitespace-nowrap font-display text-[19vw] font-bold leading-[0.78] tracking-[-0.06em] text-sunken lg:text-[248px]">
            {EVENT.shortName}
          </div>
        </Container>
      </div>

      <div className="border-t border-line">
        <Container className="flex flex-col gap-2 py-6 text-meta text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {year} {EVENT.organizer.name.replace(/^The /, '')}
          </span>
          <span>
            Built on{' '}
            <a href="https://zite.com" target="_blank" rel="noreferrer" className="font-semibold text-ink-2 hover:text-ink">
              Zite
            </a>
          </span>
        </Container>
      </div>
    </footer>
  );
}
