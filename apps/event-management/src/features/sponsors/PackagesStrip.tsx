import { motion } from 'framer-motion';
import { fmtMoneyCompact } from '@project/shared/format';
import { Card, cn, easeOutExpo } from '@project/shared/ui';
import type { SponsorPackage } from './queries';
import { TIER_ICON } from './TierBadge';

/** What's left to sell: one cell per package, spots taken by Committed and Paid sponsors. */
export function PackagesStrip({ packages }: { packages: SponsorPackage[] }) {
  if (!packages.length) return null;
  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
        <h2 className="text-micro uppercase text-ink-3">Packages</h2>
        <span className="tabular text-meta text-ink-3">
          {packages.reduce((n, p) => n + p.left, 0)} of {packages.reduce((n, p) => n + p.spots, 0)} spots left to sell
        </span>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4">
        {packages.map((p, i) => {
          const Glyph = TIER_ICON[p.tier];
          const over = p.taken > p.spots;
          const full = p.taken >= p.spots;
          return (
            <li
              key={p.tier}
              className={cn('flex flex-col gap-2 border-line px-5 py-4 sm:px-6', i % 2 === 1 && 'border-l', i >= 2 && 'max-lg:border-t', i === 2 && 'lg:border-l')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-ui font-semibold text-ink">
                  {Glyph && <Glyph size={14} weight="bold" className="shrink-0 text-ink-3" />}
                  <span className="truncate">{p.tier}</span>
                </span>
                <span className="tabular shrink-0 text-meta text-ink-3">{fmtMoneyCompact(p.price)}</span>
              </div>
              <div className="flex h-1.5 w-full gap-[3px]" aria-hidden>
                {Array.from({ length: Math.max(p.spots, p.taken) }).map((_, k) => (
                  <motion.span
                    key={k}
                    className={cn('h-full flex-1 rounded-full', k < p.taken ? (k >= p.spots ? 'bg-warning' : 'bg-ink') : 'bg-sunken ring-1 ring-inset ring-line')}
                    initial={{ opacity: 0, scaleX: 0.4 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    transition={{ duration: 0.4, delay: 0.1 + k * 0.03, ease: easeOutExpo }}
                  />
                ))}
              </div>
              <span className={cn('tabular text-meta', over ? 'font-semibold text-warning' : full ? 'font-semibold text-ink' : 'text-ink-2')}>
                {p.taken} of {p.spots} taken
                <span className="font-normal text-ink-3"> · {over ? `${p.taken - p.spots} over` : full ? 'sold out' : `${p.left} left`}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
