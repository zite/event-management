import { ArrowUpRight, Bed, Car, Copy, Train, Wheelchair } from '@phosphor-icons/react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { toast } from 'sonner';
import { EVENT } from '@project/shared/event';
import { Button, easeOutExpo } from '@project/shared/ui';
import { Accent } from '../../components/Accent';
import { Reveal, RevealItem, RevealList } from '../../components/Reveal';
import { Container, Eyebrow, PageIntro } from '../../components/Section';
import { useTitle } from '../../lib/useTitle';

const VENUE_PHOTO = 'https://images.unsplash.com/photo-1531058020387-3be344556be6?w=2000&q=80';

export function VenuePage() {
  useTitle('Venue');
  const v = EVENT.venue;
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  const address = `${v.address}, ${v.city}`;

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${v.name}, ${address}`);
      toast.success('Address copied');
    } catch {
      toast.error('Copying isn’t allowed here. Select the address instead.');
    }
  };

  const details = [
    { icon: Train, title: 'Getting there', body: v.gettingThere },
    { icon: Car, title: 'Parking and bikes', body: v.parking },
    { icon: Wheelchair, title: 'Accessibility', body: v.accessibility },
  ];

  return (
    <>
      <PageIntro eyebrow="Venue" title={<Accent text={`${v.name}, on the river`} phrase="on the river" />} />

      <Container>
        <motion.div
          ref={ref}
          className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-sunken sm:aspect-[21/9]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: easeOutExpo, delay: 0.1 }}
        >
          <motion.img src={VENUE_PHOTO} alt={`Inside ${v.name}`} style={{ y, scale: 1.16 }} className="absolute inset-0 size-full object-cover" />
          <div className="grain pointer-events-none absolute inset-0 mix-blend-multiply" aria-hidden />
        </motion.div>
      </Container>

      <Container className="grid gap-12 py-16 sm:py-24 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <Eyebrow className="mb-5">Address</Eyebrow>
          <address className="font-display text-[32px] font-semibold not-italic leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]">
            {v.name}
            <br />
            <span className="text-ink-2">{v.address}</span>
            <br />
            <span className="text-ink-2">{v.city}</span>
          </address>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="primary" size="lg">
              <a href={v.mapUrl} target="_blank" rel="noreferrer">
                Open in Maps
                <ArrowUpRight size={16} weight="bold" />
              </a>
            </Button>
            <Button variant="secondary" size="lg" icon={<Copy size={18} />} onClick={copyAddress}>
              Copy address
            </Button>
          </div>
          <p className="mt-6 text-ui text-ink-2">Doors open at {EVENT.doorsOpen} on both days.</p>
        </Reveal>

        <RevealList className="flex flex-col lg:col-span-7">
          {details.map(d => (
            <RevealItem key={d.title} className="grid grid-cols-[40px_1fr] gap-4 border-t border-line py-7 first:border-t-0 first:pt-0 sm:grid-cols-[48px_1fr]">
              <span className="grid size-10 place-items-center rounded-full bg-sunken text-ink-2 sm:size-12">
                <d.icon size={20} />
              </span>
              <div>
                <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">{d.title}</h2>
                <p className="mt-2 text-pretty text-body text-ink-2">{d.body}</p>
              </div>
            </RevealItem>
          ))}
        </RevealList>
      </Container>

      {v.hotels.length > 0 && (
        <section className="border-t border-line py-16 sm:py-24">
          <Container className="grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Eyebrow className="mb-5">Where to stay</Eyebrow>
              <h2 className="text-balance font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[56px]">
                <Accent text="Hotels a short walk away" phrase="a short walk" />
              </h2>
            </Reveal>
            <RevealList className="border-t border-line lg:col-span-7">
              {v.hotels.map(h => {
                const row = (
                  <>
                    <Bed size={20} className="mt-1 shrink-0 text-ink-3" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">{h.name}</div>
                      <div className="mt-1 text-ui text-ink-2">{h.note}</div>
                    </div>
                    <div className="shrink-0 text-ui font-semibold text-ink">{h.distance}</div>
                  </>
                );
                return (
                  <RevealItem key={h.name} className="border-b border-line">
                    {h.url ? (
                      <a href={h.url} target="_blank" rel="noreferrer" className="flex items-start gap-4 py-6 hover:bg-hover/50">
                        {row}
                      </a>
                    ) : (
                      <div className="flex items-start gap-4 py-6">{row}</div>
                    )}
                  </RevealItem>
                );
              })}
            </RevealList>
          </Container>
        </section>
      )}
    </>
  );
}
