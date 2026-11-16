import { MagnifyingGlass, Scan } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { cn, springSnappy } from '@project/shared/ui';

export type Mode = 'scan' | 'search';

const OPTIONS = [
  { value: 'scan', label: 'Scan', icon: Scan },
  { value: 'search', label: 'Search', icon: MagnifyingGlass },
] as const;

/** The kit's Segmented, sized for a thumb at the door. */
export function ModeSwitch({ value, onChange, className }: { value: Mode; onChange: (m: Mode) => void; className?: string }) {
  return (
    <div role="tablist" aria-label="How to find people" className={cn('grid h-14 shrink-0 grid-cols-2 rounded-xl bg-sunken p-1 ring-1 ring-inset ring-line', className)}>
      {OPTIONS.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex items-center justify-center rounded-[10px] text-title transition-colors focus-visible:outline-offset-[-2px]',
              active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
            )}
          >
            {active && (
              <motion.span
                layoutId="door-mode-thumb"
                transition={springSnappy}
                className="absolute inset-0 rounded-[10px] bg-card shadow-[0_1px_2px_rgb(var(--shadow)/0.4)] ring-1 ring-line-strong"
              />
            )}
            <span className="relative flex items-center gap-2">
              <o.icon size={22} weight={active ? 'bold' : 'regular'} />
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
