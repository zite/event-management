import { ArrowDown, ArrowRight, MapPin } from '@phosphor-icons/react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Link } from '@tanstack/react-router';
import { EVENT, eventDateRange } from '@project/shared/event';
import { Button, Countdown, easeOutExpo } from '@project/shared/ui';
import { Accent } from '../../components/Accent';
import { Container } from '../../components/Section';

const HERO_PHOTO = 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=2000&q=80';

/** Each word rises out of its own mask, one after another. */
function MaskedTitle({ text }: { text: string }) {
  const reduce = useReducedMotion();
  return (
    <h1 className="font-display text-hero font-semibold text-ink" aria-label={text}>
      {text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: '108%' }}
            animate={{ y: 0 }}
            transition={{ duration: 1, ease: easeOutExpo, delay: 0.08 + i * 0.09 }}
          >
            {word}
            {i < text.split(' ').length - 1 && ' '}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

export function Hero() {
  const photoRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: photoRef, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.14, 1]);
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);
  const city = EVENT.venue.city.split(',')[0];
  const region = EVENT.venue.city.split(',')[1]?.trim().replace(/\s*\d+$/, '') ?? '';

  return (
    <section className="pb-6 pt-8 sm:pt-14">
      <Container>
        <motion.div
          className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro uppercase text-ink-2 sm:mb-8"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: easeOutExpo }}
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inset-0 animate-ping rounded-full bg-accent/50" />
            <span className="relative size-2 rounded-full bg-accent" />
          </span>
          <span>{eventDateRange()}</span>
          <span className="text-line-strong" aria-hidden>
            /
          </span>
          <span>
            {city}
            {region ? `, ${region}` : ''}
          </span>
        </motion.div>

        <MaskedTitle text={EVENT.name} />

        <motion.div
          className="mt-8 grid items-end gap-8 sm:mt-10 lg:grid-cols-12"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: easeOutExpo, delay: 0.35 }}
        >
          <p className="max-w-2xl text-balance font-display text-[26px] font-medium leading-[1.12] tracking-[-0.025em] text-ink sm:text-[36px] lg:col-span-7">
            <Accent text={EVENT.tagline} phrase="the craft" />
          </p>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <Button asChild variant="primary" size="xl">
              <Link to="/register">
                Register
                <ArrowRight size={18} weight="bold" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="xl">
              <Link to="/agenda">See the agenda</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          ref={photoRef}
          className="relative mt-10 aspect-[4/5] overflow-hidden rounded-3xl bg-sunken sm:mt-14 sm:aspect-[16/9] lg:aspect-[2.15/1]"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: easeOutExpo, delay: 0.45 }}
        >
          <motion.img
            src={HERO_PHOTO}
            alt={`A full room at ${EVENT.venue.name}`}
            style={{ scale, y }}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="grain pointer-events-none absolute inset-0 opacity-90 mix-blend-multiply" aria-hidden />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" aria-hidden />

          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-10">
            <div>
              <div className="mb-3 text-micro uppercase text-paper">Starts in</div>
              <Countdown tone="paper" className="max-sm:gap-2.5 max-sm:[&>div]:gap-2.5 max-sm:[&_.text-display-lg]:text-[30px]" />
            </div>
            <div className="flex items-center gap-2 text-ui font-semibold text-paper">
              <MapPin size={18} weight="fill" />
              {EVENT.venue.name}, {city}
            </div>
          </div>
        </motion.div>

        <div className="mt-6 hidden justify-center text-ink-3 sm:flex" aria-hidden>
          <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
            <ArrowDown size={18} />
          </motion.span>
        </div>
      </Container>
    </section>
  );
}
