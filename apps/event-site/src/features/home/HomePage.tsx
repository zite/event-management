import { ArrowRight, CalendarDots, Clock, MapPin } from '@phosphor-icons/react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { EVENT, daysUntilEvent, eventDateRange } from '@project/shared/event';
import { fmtMoney, plural } from '@project/shared/format';
import { AnimatedNumber, Avatar, Button, ErrorState, Skeleton, cn } from '@project/shared/ui';
import { Accent, Serif } from '../../components/Accent';
import { Disclosure } from '../../components/Disclosure';
import { Photo } from '../../components/Photo';
import { Reveal, RevealItem, RevealList } from '../../components/Reveal';
import { ArrowLink, Container, SectionHeading } from '../../components/Section';
import { SpeakerCard } from '../../components/SpeakerCard';
import { SponsorWall } from '../../components/SponsorWall';
import { TicketOption, isSelectable } from '../../components/TicketOption';
import { unsplash } from '../../lib/photo';
import { useTitle } from '../../lib/useTitle';
import { useSite, type Site, type SiteSpeaker } from '../site/queries';
import { Hero } from './Hero';

const GALLERY = [
  { id: 'photo-1515187029135-18ee286d815b', alt: 'Two attendees deep in conversation over coffee' },
  { id: 'photo-1528605248644-14dd04022da1', alt: 'A group gathered around a table at a workshop' },
  { id: 'photo-1540575467063-178a50c2df87', alt: 'A speaker on stage in front of a full room' },
];

export function HomePage() {
  useTitle(null);
  const site = useSite();
  const data = site.data;

  return (
    <>
      <Hero />
      <Facts data={data} loading={site.isPending} />
      {site.isError ? (
        <Container className="py-16">
          <ErrorState title="The program didn’t load" error={site.error} onRetry={() => site.refetch()} />
        </Container>
      ) : (
        <>
          <FeaturedSpeakers speakers={data?.speakers} />
          {data && data.speakers.length > 0 && <SpeakerMarquee speakers={data.speakers} />}
          <WhatToExpect data={data} />
          <Tickets tickets={data?.tickets} />
          {data && data.sponsors.length > 0 && (
            <section className="py-20 sm:py-28">
              <Container>
                <SectionHeading
                  eyebrow="Sponsors"
                  title={
                    <>
                      Made possible <Serif>by</Serif>
                    </>
                  }
                  action={<ArrowLink to="/sponsor">Become a sponsor</ArrowLink>}
                />
                <SponsorWall sponsors={data.sponsors} />
              </Container>
            </section>
          )}
        </>
      )}
      <FaqTeaser />
      <FinalCta />
    </>
  );
}

/* ---------- Facts ---------- */

function Facts({ data, loading }: { data?: Site; loading: boolean }) {
  const facts = [
    { value: data?.stats.days ?? 0, one: 'day', many: 'days' },
    { value: data?.stats.sessions ?? 0, one: 'session', many: 'sessions' },
    { value: data?.stats.rooms ?? 0, one: 'room', many: 'rooms' },
    { value: data?.stats.speakers ?? 0, one: 'speaker', many: 'speakers' },
  ];
  return (
    <section aria-label="The event in numbers" className="pb-4 pt-10 sm:pb-6 sm:pt-16">
      <Container>
        <dl className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
          {facts.map((f, i) => (
            <div
              key={f.many}
              className={cn(
                'flex flex-col gap-1 py-7 sm:py-9',
                i % 2 === 1 && 'border-l border-line pl-5 sm:pl-8',
                i >= 2 && 'max-lg:border-t max-lg:border-line',
                i > 0 && 'lg:border-l lg:border-line lg:pl-8',
              )}
            >
              <dd className="font-display text-[56px] font-semibold leading-none tracking-[-0.045em] text-ink sm:text-[80px]">
                {loading ? <Skeleton className="h-[56px] w-20 sm:h-[80px]" /> : <AnimatedNumber value={f.value} />}
              </dd>
              <dt className="text-ui text-ink-2">{loading ? ' ' : f.value === 1 ? f.one : f.many}</dt>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

/* ---------- Speakers ---------- */

function FeaturedSpeakers({ speakers }: { speakers?: SiteSpeaker[] }) {
  const featured = useMemo(() => {
    if (!speakers) return [];
    const picked = speakers.filter(s => s.featured);
    return (picked.length >= 4 ? picked : [...picked, ...speakers.filter(s => !s.featured)]).slice(0, 4);
  }, [speakers]);
  if (speakers && speakers.length === 0) return null;
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Speakers"
          title={
            <>
              People who have <Serif>done the work</Serif>
            </>
          }
          description="Practitioners, not pundits. Everyone on stage has shipped the thing they’re talking about."
          action={speakers && <ArrowLink to="/speakers">All {plural(speakers.length, 'speaker')}</ArrowLink>}
        />
        {!speakers ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
                <Skeleton className="mt-4 h-5 w-2/3" />
                <Skeleton className="mt-2 h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <RevealList className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {featured.map(s => (
              <RevealItem key={s.id}>
                <SpeakerCard speaker={s} />
              </RevealItem>
            ))}
          </RevealList>
        )}
      </Container>
    </section>
  );
}

function SpeakerMarquee({ speakers }: { speakers: SiteSpeaker[] }) {
  // Repeat short lists so one copy is always wider than the screen.
  const base = useMemo(() => {
    const out: SiteSpeaker[] = [];
    while (out.length < 10) out.push(...speakers);
    return out;
  }, [speakers]);
  const row = (copy: number) => (
    <ul className="flex shrink-0 items-center" aria-hidden={copy > 0}>
      {base.map((s, i) => (
        <li key={`${copy}-${s.id}-${i}`} className="flex items-center">
          <Link to="/speakers/$id" params={{ id: s.id }} tabIndex={copy > 0 ? -1 : undefined} className="flex items-center gap-4 px-6 sm:px-8">
            <Avatar name={s.fullName} src={s.headshot} size="lg" />
            <span className="whitespace-nowrap font-display text-[28px] font-semibold tracking-[-0.03em] text-ink transition-colors hover:text-accent sm:text-[36px]">
              {s.fullName}
            </span>
          </Link>
          <span className="size-1.5 rounded-full bg-line-strong" aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="Everyone speaking" className="fade-x pause-on-hover overflow-hidden border-y border-line py-8 sm:py-10">
      <div className="flex w-max animate-marquee [animation-duration:70s]">
        {row(0)}
        {row(1)}
      </div>
    </section>
  );
}

/* ---------- What to expect ---------- */

function WhatToExpect({ data }: { data?: Site }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const slow = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const fast = useTransform(scrollYProgress, [0, 1], [70, -50]);
  const city = EVENT.venue.city.split(',')[0];
  const facts = [
    { icon: CalendarDots, text: eventDateRange() },
    { icon: Clock, text: `Doors open at ${EVENT.doorsOpen} both days` },
    { icon: MapPin, text: `${EVENT.venue.name}, ${city}` },
  ];
  return (
    <section className="py-20 sm:py-28">
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionHeading
            className="mb-8 sm:mb-10"
            eyebrow="What to expect"
            title={
              <>
                Less pitch, more <Serif>practice</Serif>
              </>
            }
          />
          <Reveal>
            <p className="text-pretty text-[19px] leading-[30px] text-ink-2">{EVENT.description}</p>
            <ul className="mt-8 flex flex-col divide-y divide-line border-y border-line">
              {facts.map(f => (
                <li key={f.text} className="flex items-center gap-3 py-3.5 text-ui text-ink">
                  <f.icon size={18} className="text-ink-3" />
                  {f.text}
                </li>
              ))}
              {data && (
                <li className="flex items-center gap-3 py-3.5 text-ui text-ink">
                  <span className="grid size-[18px] place-items-center" aria-hidden>
                    <span className="size-1.5 rounded-full bg-ink-3" />
                  </span>
                  {plural(data.stats.sessions, 'session')} across {plural(data.stats.rooms, 'room')}
                </li>
              )}
            </ul>
            <div className="mt-8">
              <ArrowLink to="/agenda">Browse the agenda</ArrowLink>
            </div>
          </Reveal>
        </div>

        <div ref={ref} className="grid grid-cols-2 gap-3 sm:gap-5 lg:col-span-7">
          <motion.div style={{ y: slow }} className="row-span-2 aspect-[3/4] overflow-hidden rounded-3xl bg-sunken sm:aspect-auto">
            <Photo src={unsplash(GALLERY[2].id, 1200)} alt={GALLERY[2].alt} />
          </motion.div>
          <motion.div style={{ y: fast }} className="aspect-[4/5] overflow-hidden rounded-3xl bg-sunken">
            <Photo src={unsplash(GALLERY[0].id, 1200)} alt={GALLERY[0].alt} />
          </motion.div>
          <motion.div style={{ y: fast }} className="aspect-[4/5] overflow-hidden rounded-3xl bg-sunken">
            <Photo src={unsplash(GALLERY[1].id, 1200)} alt={GALLERY[1].alt} />
          </motion.div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Tickets ---------- */

function Tickets({ tickets }: { tickets?: Site['tickets'] }) {
  const navigate = useNavigate();
  const firstOnSale = tickets?.find(t => t.state === 'On sale') ?? tickets?.find(isSelectable);
  const [picked, setPicked] = useState<string | null>(null);
  const selectedId = picked ?? firstOnSale?.id ?? null;
  const selected = tickets?.find(t => t.id === selectedId);

  if (tickets && tickets.length === 0) return null;
  return (
    <section id="tickets" className="border-y border-line bg-card/60 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Tickets"
          title={
            <>
              Save your <Serif>seat</Serif>
            </>
          }
          description="Prices are in US dollars. You won’t be charged when you register: we’ll email payment details to you."
        />
        {!tickets ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[300px] rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            <RevealList
              role="radiogroup"
              aria-label="Tickets"
              className={cn('grid gap-4', tickets.length >= 4 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3')}
            >
              {tickets.map(t => (
                <RevealItem key={t.id}>
                  <TicketOption name="home-ticket" ticket={t} selected={t.id === selectedId} onSelect={() => setPicked(t.id)} />
                </RevealItem>
              ))}
            </RevealList>

            <Reveal className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0">
                {selected ? (
                  <>
                    <div className="text-micro uppercase text-ink-3">{selected.state === 'Sold out' ? 'Waitlist' : 'Your ticket'}</div>
                    <div className="mt-1 truncate font-display text-title font-semibold text-ink">
                      {selected.name} · <span className="tabular">{fmtMoney(selected.price, { free: true })}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-ui text-ink-2">Sales are closed right now. Write to {EVENT.organizer.email} and we’ll help.</div>
                )}
              </div>
              <Button
                variant="primary"
                size="lg"
                disabled={!selected}
                iconRight={<ArrowRight size={18} weight="bold" />}
                onClick={() => selected && navigate({ to: '/register', search: { ticket: selected.id } })}
              >
                {selected?.state === 'Sold out' ? 'Join the waitlist' : 'Continue to register'}
              </Button>
            </Reveal>
          </>
        )}
      </Container>
    </section>
  );
}

/* ---------- FAQ + final call ---------- */

function FaqTeaser() {
  return (
    <section className="py-20 sm:py-28">
      <Container className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading
            className="mb-6"
            eyebrow="FAQ"
            title={
              <>
                Good <Serif>questions</Serif>
              </>
            }
          />
          <Reveal>
            <ArrowLink to="/faq">All questions</ArrowLink>
          </Reveal>
        </div>
        <Reveal className="border-t border-line lg:col-span-7">
          {EVENT.faq.slice(0, 3).map(item => (
            <Disclosure key={item.question} question={item.question}>
              {item.answer}
            </Disclosure>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}

function FinalCta() {
  const city = EVENT.venue.city.split(',')[0];
  const days = daysUntilEvent();
  return (
    <section className="pb-20 sm:pb-28">
      <Container>
        <Reveal className="relative overflow-hidden rounded-3xl bg-ink px-6 py-16 text-paper sm:px-14 sm:py-24">
          <div className="grain pointer-events-none absolute inset-0 opacity-60 mix-blend-screen" aria-hidden />
          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="text-micro uppercase text-line-strong">
                {eventDateRange()}
                {days > 0 ? ` · ${plural(days, 'day')} to go` : ''}
              </div>
              <h2 className="mt-5 text-balance font-display text-[48px] font-semibold leading-[0.96] tracking-[-0.045em] sm:text-[88px]">
                <Accent text={`See you in ${city}.`} phrase={city} />
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Button asChild variant="primary" size="xl">
                <Link to="/register">Register</Link>
              </Button>
              <Button asChild size="xl" className="border border-paper/25 bg-transparent text-paper hover:bg-paper/10">
                <Link to="/agenda">See the agenda</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
