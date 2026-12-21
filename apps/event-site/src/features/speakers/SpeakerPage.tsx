import { ArrowLeft, ArrowUpRight, Clock, LinkedinLogo, MapPin } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Link, useParams } from '@tanstack/react-router';
import { EVENT, dayKey, eventDays } from '@project/shared/event';
import { fmtLongDay, fmtTimeRange, initials } from '@project/shared/format';
import { Button, ErrorState, Skeleton, easeOutExpo } from '@project/shared/ui';
import { NotFound } from '../../components/NotFound';
import { Photo } from '../../components/Photo';
import { Reveal } from '../../components/Reveal';
import { ArrowLink, Container, Eyebrow } from '../../components/Section';
import { SpeakerCard } from '../../components/SpeakerCard';
import { photo } from '../../lib/photo';
import { useTitle } from '../../lib/useTitle';
import { useSite } from '../site/queries';

export function SpeakerPage() {
  const { id } = useParams({ from: '/_app/speakers/$id' });
  const site = useSite();
  const speaker = site.data?.speakers.find(s => s.id === id);
  useTitle(speaker?.fullName ?? 'Speaker');

  if (site.isPending) return <SpeakerSkeleton />;
  if (site.isError)
    return (
      <Container className="py-24">
        <ErrorState title="This speaker didn’t load" error={site.error} onRetry={() => site.refetch()} />
      </Container>
    );
  if (!speaker)
    return (
      <NotFound
        title="We couldn’t find that speaker"
        description="They may have changed plans, or the link is out of date. Everyone confirmed is on the speakers page."
        action={
          <Button asChild variant="secondary" size="lg">
            <Link to="/speakers">See all speakers</Link>
          </Button>
        }
      />
    );

  const others = (site.data?.speakers ?? []).filter(s => s.id !== speaker.id);
  const days = eventDays();
  const src = photo(speaker.headshot, 960, 1200);
  const linkedIn = speaker.linkedIn ? (/^https?:\/\//.test(speaker.linkedIn) ? speaker.linkedIn : `https://${speaker.linkedIn}`) : null;

  return (
    <>
      <Container className="pb-20 pt-8 sm:pt-12">
        <Link to="/speakers" className="inline-flex items-center gap-1.5 rounded-sm text-ui font-semibold text-ink-2 transition-colors hover:text-ink">
          <ArrowLeft size={16} />
          All speakers
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: easeOutExpo }}
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-sunken lg:sticky lg:top-24">
              {src ? (
                <Photo src={src} alt={speaker.fullName} loading="eager" />
              ) : (
                <span className="absolute inset-0 grid place-items-center font-display text-[120px] font-semibold tracking-[-0.05em] text-ink-3" aria-hidden>
                  {initials(speaker.fullName)}
                </span>
              )}
              <div className="grain pointer-events-none absolute inset-0 mix-blend-multiply" aria-hidden />
            </div>
          </motion.div>

          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: easeOutExpo, delay: 0.1 }}
          >
            {speaker.company && <Eyebrow className="mb-5">{speaker.company}</Eyebrow>}
            <h1 className="text-balance font-display text-[48px] font-semibold leading-[0.96] tracking-[-0.045em] text-ink sm:text-[80px]">
              {speaker.fullName}
            </h1>
            {speaker.jobTitle && <p className="mt-4 font-display text-[22px] font-medium tracking-[-0.02em] text-ink-2">{speaker.jobTitle}</p>}
            {linkedIn && (
              <Button asChild variant="secondary" className="mt-6">
                <a href={linkedIn} target="_blank" rel="noreferrer">
                  <LinkedinLogo size={18} />
                  LinkedIn
                  <ArrowUpRight size={14} />
                </a>
              </Button>
            )}

            {speaker.bio && <p className="mt-10 max-w-2xl text-pretty text-[19px] leading-[31px] text-ink">{speaker.bio}</p>}

            <section className="mt-14">
              <h2 className="text-micro uppercase text-ink-3">{speaker.sessions.length === 1 ? 'Session' : 'Sessions'}</h2>
              {speaker.sessions.length === 0 ? (
                <p className="mt-4 text-ui text-ink-2">Their session will be announced soon.</p>
              ) : (
                <ul className="mt-4 flex flex-col border-t border-line">
                  {speaker.sessions.map(s => {
                    const dayIndex = s.startsAt ? days.indexOf(dayKey(s.startsAt)) : -1;
                    return (
                      <li key={s.id}>
                        <Link
                          to="/agenda"
                          search={{ session: s.id }}
                          className="group flex flex-col gap-2 border-b border-line py-5 transition-colors sm:flex-row sm:items-center sm:gap-8"
                        >
                          <div className="w-44 shrink-0">
                            <div className="text-ui font-semibold text-ink">
                              {dayIndex >= 0 ? `Day ${dayIndex + 1} · ` : ''}
                              {fmtLongDay(s.startsAt).split(',')[0]}
                            </div>
                            <div className="tabular flex items-center gap-1.5 text-meta text-ink-2">
                              <Clock size={14} className="text-ink-3" />
                              {fmtTimeRange(s.startsAt, s.endsAt)} {EVENT.timezoneLabel}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-[20px] font-semibold leading-snug tracking-[-0.02em] text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">
                              {s.title}
                            </div>
                            {s.roomName && (
                              <div className="mt-1 flex items-center gap-1.5 text-meta text-ink-2">
                                <MapPin size={14} className="text-ink-3" />
                                {s.roomName}
                              </div>
                            )}
                          </div>
                          <ArrowUpRight size={18} className="hidden shrink-0 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:block" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </motion.div>
        </div>
      </Container>

      {others.length > 0 && (
        <section className="border-t border-line py-16 sm:py-20">
          <Container>
            <Reveal className="mb-8 flex items-end justify-between gap-4">
              <h2 className="font-display text-[32px] font-semibold tracking-[-0.03em] text-ink">Also speaking</h2>
              <ArrowLink to="/speakers">All speakers</ArrowLink>
            </Reveal>
            <div className="-mx-5 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8">
              {others.map(s => (
                <SpeakerCard key={s.id} speaker={s} size="sm" className="w-[168px] shrink-0 snap-start sm:w-[208px]" />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}

function SpeakerSkeleton() {
  return (
    <Container className="pb-20 pt-8 sm:pt-12" aria-busy>
      <Skeleton className="h-5 w-28" />
      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
        <Skeleton className="aspect-[4/5] w-full rounded-3xl lg:col-span-5" />
        <div className="lg:col-span-7">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-6 h-16 w-4/5" />
          <Skeleton className="mt-4 h-6 w-1/3" />
          <Skeleton className="mt-10 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-11/12" />
          <Skeleton className="mt-3 h-4 w-3/4" />
        </div>
      </div>
    </Container>
  );
}
