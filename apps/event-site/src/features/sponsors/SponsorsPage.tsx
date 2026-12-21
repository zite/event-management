import { ArrowRight, ArrowUpRight, HandHeart } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { EVENT } from '@project/shared/event';
import { Button, EmptyState, ErrorState, Skeleton, Wordmark, cn } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { Reveal, RevealItem, RevealList } from '../../components/Reveal';
import { Container, PageIntro } from '../../components/Section';
import { groupByTier } from '../../components/SponsorWall';
import { useTitle } from '../../lib/useTitle';
import { useSite } from '../site/queries';

const host = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

export function SponsorsPage() {
  useTitle('Sponsors');
  const site = useSite();
  const sponsors = site.data?.sponsors;
  const packages = EVENT.sponsorship.packages;

  return (
    <>
      <PageIntro
        eyebrow="Sponsors"
        title={
          <>
            The companies behind <Serif>{EVENT.shortName}</Serif>
          </>
        }
        description="Sponsors keep ticket prices down and the coffee flowing. Stop by their tables: they’re here to talk shop, not to scan your badge."
      >
        <div className="mt-8">
          <Button asChild variant="secondary" size="lg">
            <Link to="/sponsor">
              Become a sponsor
              <ArrowRight size={16} weight="bold" />
            </Link>
          </Button>
        </div>
      </PageIntro>

      <Container className="pb-16">
        {site.isPending ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        ) : site.isError ? (
          <ErrorState title="Sponsors didn’t load" error={site.error} onRetry={() => site.refetch()} />
        ) : !sponsors?.length ? (
          <EmptyState
            icon={HandHeart}
            title="Sponsors will appear here"
            description="We’re lining up partners for this year’s event. Want to be one of them?"
            action={
              <Button asChild variant="primary">
                <Link to="/sponsor">See sponsorship packages</Link>
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-16 sm:gap-20">
            {groupByTier(sponsors).map(group => {
              const pkg = packages.find(p => p.tier === group.tier);
              const big = group.tier === 'Platinum';
              return (
                <section key={group.tier} aria-labelledby={`tier-${group.tier}`} className="grid gap-6 lg:grid-cols-12 lg:gap-10">
                  <Reveal className="lg:col-span-4">
                    <h2 id={`tier-${group.tier}`} className="font-display text-[32px] font-semibold tracking-[-0.03em] text-ink">
                      {group.tier}
                    </h2>
                    {pkg && <p className="mt-2 max-w-xs text-ui text-ink-2">{pkg.summary}</p>}
                  </Reveal>
                  <RevealList className="flex flex-col gap-3 lg:col-span-8">
                    {group.sponsors.map(s => (
                      <RevealItem key={s.id}>
                        <article className="grid overflow-hidden rounded-2xl border border-line bg-card sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                          <div className={cn('grid place-items-center border-b border-line bg-paper/60 px-8 sm:border-b-0 sm:border-r', big ? 'h-48 sm:h-auto sm:min-h-[220px]' : 'h-32 sm:h-auto sm:min-h-[150px]')}>
                            <Wordmark name={s.companyName} logo={s.logo} className={cn('max-h-[60%] max-w-[85%] text-ink', big ? 'text-[34px] xl:text-[38px]' : 'text-[24px] xl:text-[26px]')} />
                          </div>
                          <div className="flex flex-col gap-3 p-6">
                            <h3 className="font-display text-title font-semibold text-ink">{s.companyName}</h3>
                            {s.description && <p className="text-pretty text-ui text-ink-2">{s.description}</p>}
                            {s.website && (
                              <a
                                href={s.website}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-auto inline-flex w-fit items-center gap-1 pt-1 text-ui font-semibold text-ink underline-offset-4 hover:underline"
                              >
                                {host(s.website)}
                                <ArrowUpRight size={14} />
                              </a>
                            )}
                          </div>
                        </article>
                      </RevealItem>
                    ))}
                  </RevealList>
                </section>
              );
            })}
          </div>
        )}
      </Container>

      <Container className="pb-24 pt-8">
        <Reveal className="grid gap-6 rounded-3xl border border-line bg-card p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <div className="text-micro uppercase text-ink-3">Become a sponsor</div>
            <h2 className="mt-3 text-balance font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[44px]">
              Put your team in the room. <Serif>We’ll save you a table.</Serif>
            </h2>
            <p className="mt-4 max-w-xl text-body text-ink-2">
              Packages start at a community table and go up to presenting the event. Or write to{' '}
              <a href={`mailto:${EVENT.organizer.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">
                {EVENT.organizer.email}
              </a>{' '}
              and tell us what you have in mind.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <Button asChild variant="primary" size="lg">
              <Link to="/sponsor">
                See packages
                <ArrowRight size={16} weight="bold" />
              </Link>
            </Button>
          </div>
        </Reveal>
      </Container>
    </>
  );
}
