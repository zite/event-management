import { ArrowUpRight } from '@phosphor-icons/react';
import { cn, Wordmark } from '@project/shared/ui';
import { RevealItem, RevealList } from './Reveal';

type SponsorLike = { id: string; companyName: string; tier: string | null; logo: string | null; website: string };

export const TIERS = ['Platinum', 'Gold', 'Silver', 'Community'] as const;

const tierStyle: Record<string, { cols: string; tile: string; mark: string }> = {
  Platinum: { cols: 'grid-cols-1', tile: 'h-40 sm:h-52', mark: 'text-[40px] sm:text-[56px]' },
  Gold: { cols: 'grid-cols-1 sm:grid-cols-2', tile: 'h-32 sm:h-36', mark: 'text-[30px] sm:text-[36px]' },
  Silver: { cols: 'grid-cols-2 sm:grid-cols-3', tile: 'h-24 sm:h-28', mark: 'text-[22px] sm:text-[26px]' },
  Community: { cols: 'grid-cols-2 sm:grid-cols-4', tile: 'h-20 sm:h-24', mark: 'text-[17px] sm:text-[20px]' },
};

export function groupByTier<T extends { tier: string | null }>(sponsors: T[]) {
  const known = TIERS.map(tier => ({ tier: tier as string, sponsors: sponsors.filter(s => s.tier === tier) }));
  const other = sponsors.filter(s => !TIERS.includes((s.tier ?? '') as (typeof TIERS)[number]));
  return [...known, { tier: 'Partners', sponsors: other }].filter(g => g.sponsors.length > 0);
}

/** Sponsors by tier: Platinum gets the room, Community still gets a seat. */
export function SponsorWall({ sponsors }: { sponsors: SponsorLike[] }) {
  return (
    <div className="flex flex-col gap-10">
      {groupByTier(sponsors).map(group => {
        const style = tierStyle[group.tier] ?? tierStyle.Community;
        return (
          <div key={group.tier} className="grid gap-4 lg:grid-cols-12 lg:gap-8">
            <div className="text-micro uppercase text-ink-3 lg:col-span-2 lg:pt-3">{group.tier}</div>
            <RevealList className={cn('grid gap-3 sm:gap-4 lg:col-span-10', style.cols)}>
              {group.sponsors.map(s => {
                const inner = (
                  <>
                    <Wordmark name={s.companyName} logo={s.logo} className={cn('max-h-[56%] max-w-[72%] text-ink', style.mark)} />
                    {s.website && (
                      <ArrowUpRight
                        size={16}
                        className="absolute right-4 top-4 text-ink-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        aria-hidden
                      />
                    )}
                  </>
                );
                const tile = cn(
                  'group relative grid place-items-center overflow-hidden rounded-2xl border border-line bg-card px-6 transition-[background-color,border-color] duration-300',
                  s.website && 'hover:border-line-strong hover:bg-hover',
                  style.tile,
                );
                return (
                  <RevealItem key={s.id}>
                    {s.website ? (
                      <a href={s.website} target="_blank" rel="noreferrer" className={tile} aria-label={`${s.companyName} website`}>
                        {inner}
                      </a>
                    ) : (
                      <div className={tile}>{inner}</div>
                    )}
                  </RevealItem>
                );
              })}
            </RevealList>
          </div>
        );
      })}
    </div>
  );
}
