import { useState } from 'react';
import { initials, pigmentFor } from '../format';
import { cn } from './cn';

const sizes = {
  xs: 'size-5 text-[9px]',
  sm: 'size-7 text-[11px]',
  md: 'size-9 text-[13px]',
  lg: 'size-12 text-[16px]',
  xl: 'size-[72px] text-[24px]',
  '2xl': 'size-28 text-[36px]',
} as const;

const pigment = {
  1: 'bg-track-1/15 text-track-1',
  2: 'bg-track-2/15 text-track-2',
  3: 'bg-track-3/15 text-track-3',
  4: 'bg-track-4/15 text-track-4',
  5: 'bg-track-5/15 text-track-5',
} as const;

export function Avatar({
  name,
  src,
  size = 'md',
  className,
  square,
}: {
  name: string | null | undefined;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
  square?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const showImage = !!src && !failed;
  return (
    <span
      className={cn(
        'relative inline-grid shrink-0 select-none place-items-center overflow-hidden font-semibold',
        square ? 'rounded-md' : 'rounded-full',
        sizes[size],
        pigment[pigmentFor(name)],
        className,
      )}
      aria-label={name ?? undefined}
    >
      <span aria-hidden className={cn('transition-opacity duration-300', showImage && loaded && 'opacity-0')}>
        {initials(name)}
      </span>
      {showImage && (
        <img
          src={src}
          alt=""
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500 ease-out-expo',
            loaded ? 'scale-100 opacity-100' : 'scale-105 opacity-0',
          )}
        />
      )}
    </span>
  );
}

/** Overlapping avatars with a "+N" tail. */
export function AvatarStack({
  people,
  max = 4,
  size = 'sm',
}: {
  people: { name: string; src?: string | null }[];
  max?: number;
  size?: keyof typeof sizes;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="flex items-center">
      {shown.map((p, i) => (
        <Avatar key={`${p.name}-${i}`} name={p.name} src={p.src} size={size} className={cn('ring-2 ring-card', i > 0 && '-ml-2')} />
      ))}
      {rest > 0 && (
        <span className={cn('-ml-2 inline-grid place-items-center rounded-full bg-sunken font-semibold text-ink-2 ring-2 ring-card', sizes[size])}>
          +{rest}
        </span>
      )}
    </span>
  );
}
