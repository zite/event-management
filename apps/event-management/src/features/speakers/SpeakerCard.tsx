import { CalendarBlank, Star } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { initials, pigmentFor, plural } from '@project/shared/format';
import { Avatar, StatusBadge, cn, listItem } from '@project/shared/ui';
import { Link } from '../../lib/router';
import { Completeness } from './Completeness';
import type { Speaker } from './queries';

const pigment = {
  1: 'bg-track-1/15 text-track-1',
  2: 'bg-track-2/15 text-track-2',
  3: 'bg-track-3/15 text-track-3',
  4: 'bg-track-4/15 text-track-4',
  5: 'bg-track-5/15 text-track-5',
} as const;

function FeaturedChip({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1 rounded-full bg-card/90 px-2 text-[11px] font-semibold text-ink shadow-hairline ring-1 ring-line backdrop-blur', className)}>
      <Star size={11} weight="bold" className="text-accent" />
      Featured
    </span>
  );
}

function Headshot({ s }: { s: Speaker }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const show = !!s.headshot && !failed;
  return (
    <div className={cn('relative aspect-[4/3] overflow-hidden', show ? 'bg-sunken' : pigment[pigmentFor(s.fullName)])}>
      {!show || !loaded ? (
        <span className="absolute inset-0 grid place-items-center font-display text-[56px] font-semibold tracking-[-0.03em]" aria-hidden>
          {initials(s.fullName)}
        </span>
      ) : null}
      {show && (
        <img
          src={s.headshot!}
          alt=""
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500 ease-out-expo group-hover:scale-[1.03]',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
      {s.featured && <FeaturedChip className="absolute left-3 top-3" />}
    </div>
  );
}

export function SpeakerCard({ s }: { s: Speaker }) {
  return (
    <motion.li variants={listItem} layout="position">
      <Link
        to={`/speakers/${s.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-card transition-[box-shadow,transform,border-color] duration-200 ease-out-expo hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none"
      >
        <Headshot s={s} />
        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="min-w-0">
            <h3 className="truncate text-title text-ink">{s.fullName}</h3>
            <p className="truncate text-meta text-ink-3">{[s.jobTitle, s.company].filter(Boolean).join(' · ') || 'Role not added yet'}</p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <StatusBadge status={s.status} />
            <span className="inline-flex items-center gap-1.5 text-meta text-ink-2">
              <CalendarBlank size={14} className="text-ink-3" />
              {s.sessions.length ? plural(s.sessions.length, 'session') : 'No sessions'}
            </span>
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
            <span className="text-micro uppercase text-ink-3">Details</span>
            <Completeness missing={s.missing} />
          </div>
        </div>
      </Link>
    </motion.li>
  );
}

/** For one or two speakers: an editorial row instead of a sparse grid. */
export function SpeakerRow({ s }: { s: Speaker }) {
  return (
    <motion.li variants={listItem} layout="position">
      <Link to={`/speakers/${s.id}`} className="flex min-h-[76px] items-center gap-4 px-5 py-3 transition-colors hover:bg-hover/70 sm:px-6">
        <Avatar name={s.fullName} src={s.headshot} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-ui font-semibold text-ink">{s.fullName}</span>
            {s.featured && <FeaturedChip />}
          </span>
          <span className="block truncate text-meta text-ink-3">{[s.jobTitle, s.company].filter(Boolean).join(' · ') || 'Role not added yet'}</span>
        </span>
        <span className="hidden text-meta text-ink-2 md:block">{s.sessions.length ? plural(s.sessions.length, 'session') : 'No sessions'}</span>
        <Completeness missing={s.missing} className="hidden sm:inline-flex" />
        <StatusBadge status={s.status} />
      </Link>
    </motion.li>
  );
}
