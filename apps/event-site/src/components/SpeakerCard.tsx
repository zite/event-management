import { ArrowUpRight } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { initials } from '@project/shared/format';
import { cn } from '@project/shared/ui';
import { photo } from '../lib/photo';
import { Photo } from './Photo';

type SpeakerLike = { id: string; fullName: string; jobTitle: string; company: string; headshot: string | null };

/** A portrait card. The role slides up over the photo on hover. */
export function SpeakerCard({ speaker, size = 'md', className }: { speaker: SpeakerLike; size?: 'md' | 'sm'; className?: string }) {
  const src = photo(speaker.headshot, size === 'md' ? 640 : 360, size === 'md' ? 800 : 450);
  return (
    <Link to="/speakers/$id" params={{ id: speaker.id }} className={cn('group block rounded-2xl', className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sunken">
        {src ? (
          <Photo
            src={src}
            alt={speaker.fullName}
            className="transition-[transform,opacity] duration-[900ms] ease-out-expo group-hover:scale-[1.045]"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-display text-[56px] font-semibold tracking-[-0.04em] text-ink-3" aria-hidden>
            {initials(speaker.fullName)}
          </span>
        )}
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink/80 via-ink/40 to-transparent text-paper',
            'translate-y-3 opacity-0 transition-[transform,opacity] duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100',
            size === 'md' ? 'p-5 pt-16' : 'p-4 pt-12',
          )}
        >
          <span className={cn('font-semibold leading-snug', size === 'md' ? 'text-ui' : 'text-meta')}>
            {speaker.jobTitle}
            {speaker.company && (
              <>
                <br />
                {speaker.company}
              </>
            )}
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper text-ink">
            <ArrowUpRight size={16} weight="bold" />
          </span>
        </div>
      </div>
      <div className={size === 'md' ? 'mt-4' : 'mt-3'}>
        <div className={cn('font-display font-semibold tracking-[-0.02em] text-ink', size === 'md' ? 'text-[19px] leading-6' : 'text-ui')}>{speaker.fullName}</div>
        <div className={cn('line-clamp-2 text-ink-2', size === 'md' ? 'mt-0.5 text-ui' : 'text-meta')}>
          {[speaker.jobTitle, speaker.company].filter(Boolean).join(' · ')}
        </div>
      </div>
    </Link>
  );
}
