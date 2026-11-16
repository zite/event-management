import { ArrowDown, Check, IdentificationBadge, Storefront } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { EVENT } from '@project/shared/event';
import { fmtMoney, plural } from '@project/shared/format';
import { Badge, Button, ErrorState, Skeleton, cn, easeOutExpo } from '@project/shared/ui';
import { Accent, Serif } from '../../components/Accent';
import { Reveal, RevealItem, RevealList } from '../../components/Reveal';
import { Container, Eyebrow, SectionHeading } from '../../components/Section';
import { SponsorWall } from '../../components/SponsorWall';
import { useTitle } from '../../lib/useTitle';
import { InquiryForm } from './InquiryForm';
import { availability, useSponsorship, type SponsorPackageView } from './queries';

export function SponsorPage() {
  useTitle(`Sponsor ${EVENT.shortName}`);
  const q = useSponsorship();
  const [tier, setTier] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const s = EVENT.sponsorship;

  const choose = (t: string) => {
    setTier(t);
    setFocusTick(n => n + 1);
    document.getElementById('inquiry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Hero */}
      <Container className="pb-12 pt-12 sm:pb-16 sm:pt-20">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: easeOutExpo }}>
          <Eyebrow className="mb-6">Sponsor {EVENT.name}</Eyebrow>
          <h1 className="max-w-5xl text-balance font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[84px]">
            <Accent text={s.headline} phrase="in the room" />
          </h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
            <p className="max-w-2xl text-pretty text-[17px] leading-[27px] text-ink-2 sm:text-[19px] sm:leading-[30px] lg:col-span-8">{s.intro}</p>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Button
                variant="secondary"
                size="lg"
                iconRight={<ArrowDown size={16} weight="bold" />}
                onClick={() => document.getElementById('packages')?.scrollIntoView({ behavior: 'smooth' })}
              >
                See packages
              </Button>
            </div>
          </div>
        </motion.div>
      </Container>

      {/* Audience */}
      <section aria-label="Who comes" className="border-y border-line">
        <Container>
          <RevealList className="grid sm:grid-cols-3">
            {s.audience.map((a, i) => (
              <RevealItem key={a.label} className={cn('py-8 sm:py-12', i > 0 && 'border-t border-line sm:border-l sm:border-t-0 sm:pl-8')}>
                <div className="font-display text-[64px] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[88px]">{a.value}</div>
                <div className="mt-3 max-w-[220px] text-body text-ink-2">{a.label}</div>
              </RevealItem>
            ))}
          </RevealList>
        </Container>
      </section>

      {/* Packages */}
      <section id="packages" className="scroll-mt-20 py-20 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow="Packages"
            title={
              <>
                Choose your <Serif>package</Serif>
              </>
            }
            description="Every package includes staff passes, your logo on the site and a place in the printed program. Prices are in US dollars."
          />
          {q.isPending ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[520px] rounded-2xl" />
              ))}
            </div>
          ) : q.isError ? (
            <ErrorState title="Packages didn’t load" error={q.error} onRetry={() => q.refetch()} />
          ) : (
            <RevealList className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
              {q.data.packages.map(p => (
                <RevealItem key={p.tier} className="h-full">
                  <PackageCard pkg={p} featured={p.tier === 'Platinum'} chosen={tier === p.tier} onChoose={() => choose(p.tier)} />
                </RevealItem>
              ))}
            </RevealList>
          )}
        </Container>
      </section>

      {/* Current sponsors */}
      {q.data && q.data.sponsors.length > 0 && (
        <section className="border-t border-line py-20 sm:py-28">
          <Container>
            <SectionHeading
              eyebrow="In good company"
              title={
                <>
                  This year’s <Serif>sponsors</Serif>
                </>
              }
            />
            <SponsorWall sponsors={q.data.sponsors} />
          </Container>
        </section>
      )}

      {/* Inquiry */}
      <section id="inquiry" className="scroll-mt-16 border-t border-line bg-card/60 py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              className="mb-8"
              eyebrow="Get in touch"
              title={
                <>
                  Let’s <Serif>talk</Serif>
                </>
              }
              description="Tell us a little about your team and which package fits. A person on the team replies within two working days, usually sooner."
            />
            <Reveal>
              <ol className="flex flex-col border-t border-line">
                {[
                  'We reply within two working days with availability and a short call link.',
                  'We agree on the package and send an invoice. Nothing is booked until you say yes.',
                  'You get access to the sponsor portal to add your logo and hand out staff passes.',
                ].map((step, i) => (
                  <li key={step} className="flex gap-4 border-b border-line py-4 text-ui text-ink-2">
                    <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-ink text-meta font-semibold text-paper">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-ui text-ink-2">
                Rather write directly?{' '}
                <a href={`mailto:${EVENT.organizer.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">
                  {EVENT.organizer.email}
                </a>
              </p>
            </Reveal>
          </div>
          <div id="inquiry-form" className="scroll-mt-24 lg:col-span-7">
            <InquiryForm packages={q.data?.packages} loading={q.isPending} tier={tier} onTier={setTier} focusTick={focusTick} />
          </div>
        </Container>
      </section>
    </>
  );
}

function PackageCard({ pkg, featured, chosen, onChoose }: { pkg: SponsorPackageView; featured: boolean; chosen: boolean; onChoose: () => void }) {
  const a = availability(pkg);
  const soldOut = pkg.left <= 0;
  return (
    <article
      className={cn(
        'relative flex h-full flex-col rounded-2xl p-6 transition-[box-shadow,border-color] duration-300 sm:p-7',
        featured ? 'bg-ink text-paper shadow-pop' : 'border border-line bg-card',
        chosen && !featured && 'border-ink shadow-[0_0_0_1px_rgb(var(--ink))]',
        chosen && featured && 'shadow-[0_0_0_3px_rgb(var(--line-strong))]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className={cn('font-display text-[24px] font-semibold tracking-[-0.025em]', featured ? 'text-paper' : 'text-ink')}>{pkg.tier}</h3>
        {featured ? (
          <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-meta font-medium', soldOut ? 'bg-paper text-danger' : 'bg-paper/15 text-paper')}>
            <span className={cn('size-1.5 rounded-full', soldOut ? 'bg-danger' : 'bg-paper')} aria-hidden />
            {a.label}
          </span>
        ) : (
          <Badge tone={a.tone} dot>
            {a.label}
          </Badge>
        )}
      </div>
      <div className={cn('mt-6 tabular font-display text-[40px] font-semibold leading-none tracking-[-0.035em]', featured ? 'text-paper' : 'text-ink')}>
        {fmtMoney(pkg.price)}
      </div>
      <p className={cn('mt-3 text-ui', featured ? 'text-line-strong' : 'text-ink-2')}>{pkg.summary}</p>
      <p className={cn('mt-1 text-meta', featured ? 'text-line-strong' : 'text-ink-3')}>{a.detail}</p>

      <div className={cn('my-6 h-px', featured ? 'bg-paper/15' : 'bg-line')} />

      <ul className="flex flex-col gap-3 text-ui">
        <li className="flex gap-3">
          <Storefront size={18} className={cn('mt-px shrink-0', featured ? 'text-line-strong' : 'text-ink-3')} />
          <span>{pkg.booth}</span>
        </li>
        <li className="flex gap-3">
          <IdentificationBadge size={18} className={cn('mt-px shrink-0', featured ? 'text-line-strong' : 'text-ink-3')} />
          <span>{plural(pkg.passes, 'staff pass', 'staff passes')}</span>
        </li>
        {pkg.benefits.map(b => (
          <li key={b} className="flex gap-3">
            <Check size={18} weight="bold" className={cn('mt-px shrink-0', featured ? 'text-paper' : 'text-success')} />
            <span className={featured ? 'text-paper' : 'text-ink'}>{b}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <Button
          size="lg"
          className={cn('w-full', featured && 'border-0 bg-paper text-ink hover:bg-paper/90')}
          variant="secondary"
          disabled={soldOut}
          onClick={onChoose}
          aria-pressed={chosen}
        >
          {soldOut ? 'Sold out' : chosen ? `${pkg.tier} chosen` : `Choose ${pkg.tier}`}
        </Button>
      </div>
    </article>
  );
}
