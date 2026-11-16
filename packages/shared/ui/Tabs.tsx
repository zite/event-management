import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';
import { cn } from './cn';
import { springSnappy } from './motion';

export type TabOption<T extends string> = { value: T; label: ReactNode; count?: number };

/** Underlined tabs for switching sections of a page. The underline slides. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: TabOption<T>[];
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={cn('flex items-center gap-1 border-b border-line', className)}>
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex h-11 items-center gap-2 px-3 text-ui font-semibold transition-colors',
              active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn('tabular rounded-full px-1.5 text-meta', active ? 'bg-ink text-paper' : 'bg-sunken text-ink-2')}>
                {o.count}
              </span>
            )}
            {active && <motion.span layoutId={`tab-${id}`} transition={springSnappy} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink" />}
          </button>
        );
      })}
    </div>
  );
}

/** A pill group for filters. The thumb slides between options. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: TabOption<T>[];
  size?: 'sm' | 'md';
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn('inline-flex items-center rounded-md bg-sunken p-0.5 ring-1 ring-inset ring-line', className)}>
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={cn(
              'relative flex items-center gap-1.5 rounded-[6px] font-semibold transition-colors',
              size === 'sm' ? 'h-7 px-2.5 text-meta' : 'h-8 px-3 text-ui',
              active ? 'text-ink' : 'text-ink-3 hover:text-ink-2',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={springSnappy}
                className="absolute inset-0 rounded-[6px] bg-card shadow-[0_1px_2px_rgb(var(--shadow)/0.12),0_0_0_1px_rgb(var(--line))]"
              />
            )}
            <span className="relative">{o.label}</span>
            {o.count !== undefined && <span className="tabular relative text-ink-3">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  disabled,
  label,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className="relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full bg-line-strong transition-colors duration-200 data-[state=checked]:bg-ink disabled:opacity-50"
    >
      <SwitchPrimitive.Thumb className="block size-[18px] translate-x-[2px] rounded-full bg-card shadow-[0_1px_3px_rgb(var(--shadow)/0.3)] transition-transform duration-200 ease-out-expo data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  );
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
}) {
  const box = (
    <CheckboxPrimitive.Root
      checked={checked}
      onCheckedChange={v => onCheckedChange(v === true)}
      disabled={disabled}
      className="grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-control bg-card transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent"
    >
      <CheckboxPrimitive.Indicator className="animate-pop-in text-on-accent">
        <Check size={12} weight="bold" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!label) return box;
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-ui text-ink">
      {box}
      {label}
    </label>
  );
}
