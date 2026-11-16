import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';
import { cn } from './cn';

export const popoverClass =
  'z-50 min-w-[200px] overflow-hidden rounded-lg border border-line bg-card p-1 shadow-pop data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1';

export type MenuItem =
  | { type?: 'item'; label: string; icon?: ReactNode; onSelect: () => void; tone?: 'danger'; disabled?: boolean; hint?: string }
  | { type: 'separator' }
  | { type: 'label'; label: string };

export function Menu({ trigger, items, align = 'end' }: { trigger: ReactNode; items: MenuItem[]; align?: 'start' | 'end' }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={6} className={popoverClass}>
          {items.map((item, i) => {
            if (item.type === 'separator') return <DropdownMenu.Separator key={i} className="my-1 h-px bg-line" />;
            if (item.type === 'label')
              return (
                <DropdownMenu.Label key={i} className="px-2.5 pb-1 pt-2 text-micro uppercase text-ink-3">
                  {item.label}
                </DropdownMenu.Label>
              );
            return (
              <DropdownMenu.Item
                key={i}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={cn(
                  'flex h-9 cursor-default select-none items-center gap-2.5 rounded-sm px-2.5 text-ui outline-none transition-colors',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                  item.tone === 'danger' ? 'text-danger data-[highlighted]:bg-danger/10' : 'text-ink data-[highlighted]:bg-hover',
                )}
              >
                {item.icon && <span className={cn('shrink-0', item.tone !== 'danger' && 'text-ink-2')}>{item.icon}</span>}
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint && <span className="text-meta text-ink-3">{item.hint}</span>}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={350} skipDelayDuration={150}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export function Tooltip({ content, children, side = 'top' }: { content: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  if (!content) return <>{children}</>;
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className="z-[60] max-w-[260px] rounded-sm bg-ink px-2.5 py-1.5 text-meta text-paper shadow-pop data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95"
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
