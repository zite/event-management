import { Check } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { fmtMoney, fmtShortDate } from '@project/shared/format';
import { Badge, cn, springSnappy, type Tone } from '@project/shared/ui';

export type TicketLike = {
  id: string;
  name: string;
  description: string;
  price: number;
  state: string;
  remaining: number | null;
  salesStart: string | null;
  hidden?: boolean;
};

/** Sold-out tickets still take sign-ups, for the waitlist. */
export const isSelectable = (t: { state: string }) => t.state === 'On sale' || t.state === 'Sold out';

export function ticketStateLabel(t: TicketLike): { label: string; tone: Tone } {
  if (t.state === 'Sold out') return { label: 'Sold out', tone: 'danger' };
  if (t.state === 'Sales ended') return { label: 'Sales ended', tone: 'neutral' };
  if (t.state === 'Not on sale') return { label: t.salesStart ? `Opens ${fmtShortDate(t.salesStart)}` : 'Not on sale yet', tone: 'info' };
  return { label: 'On sale', tone: 'success' };
}

/** Low stock is worth saying out loud; a big number isn't. */
export const fewLeft = (t: TicketLike) => t.state === 'On sale' && t.remaining != null && t.remaining <= 20;

function Price({ price, discounted, size }: { price: number; discounted: number | null; size: 'lg' | 'md' }) {
  const cls = size === 'lg' ? 'text-display-lg' : 'text-display-sm';
  if (discounted == null || discounted === price) {
    return <span className={cn('tabular font-display font-semibold text-ink', cls)}>{fmtMoney(price, { free: true })}</span>;
  }
  return (
    <span className="flex items-baseline gap-2">
      <span className={cn('tabular font-display font-semibold text-ink', cls)}>{fmtMoney(discounted, { free: true })}</span>
      <s className="tabular text-ui text-ink-3">{fmtMoney(price)}</s>
    </span>
  );
}

/**
 * A ticket as a selectable card (home page grid) or row (registration).
 * Tickets that can't be bought stay visible, so nobody wonders where they went.
 */
export function TicketOption({
  ticket,
  selected,
  onSelect,
  discounted = null,
  layout = 'card',
  name,
}: {
  ticket: TicketLike;
  selected: boolean;
  onSelect: () => void;
  discounted?: number | null;
  layout?: 'card' | 'row';
  name: string;
}) {
  const selectable = isSelectable(ticket);
  const state = ticketStateLabel(ticket);
  const soldOut = ticket.state === 'Sold out';
  return (
    <label
      className={cn(
        'group relative flex cursor-pointer rounded-2xl border bg-card transition-[border-color,box-shadow,background-color] duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
        layout === 'card' ? 'h-full flex-col p-6' : 'flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6',
        selected ? 'border-accent shadow-[0_0_0_1px_rgb(var(--accent))]' : 'border-line hover:border-line-strong',
        !selectable && 'cursor-not-allowed bg-sunken/40 hover:border-line',
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={selected} disabled={!selectable} onChange={onSelect} />
      {layout === 'row' && (
        <span
          className={cn(
            'mt-1 hidden size-5 shrink-0 place-items-center rounded-full border transition-colors sm:grid',
            selected ? 'border-accent bg-accent text-on-accent' : 'border-control bg-card',
            !selectable && 'border-line-strong bg-sunken',
          )}
          aria-hidden
        >
          {selected && (
            <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={springSnappy}>
              <Check size={11} weight="bold" />
            </motion.span>
          )}
        </span>
      )}

      <div className={cn('flex min-w-0 flex-1 flex-col', layout === 'card' && 'h-full')}>
        {layout === 'card' && (
          <div className="mb-4">
            <Badge tone={state.tone} dot>
              {state.label}
            </Badge>
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <h3 className={cn('font-display text-title font-semibold tracking-[-0.015em]', selectable ? 'text-ink' : 'text-ink-2')}>{ticket.name}</h3>
          {layout === 'row' && (
            <span className="shrink-0 sm:hidden">
              <Price price={ticket.price} discounted={discounted} size="md" />
            </span>
          )}
        </div>
        {layout === 'card' && (
          <div className="mt-3">
            <Price price={ticket.price} discounted={discounted} size="lg" />
          </div>
        )}
        <p className={cn('text-pretty text-ui text-ink-2', layout === 'card' ? 'mt-3 flex-1' : 'mt-1.5')}>{ticket.description}</p>
        <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', layout === 'card' ? 'mt-5' : 'mt-3')}>
          {layout === 'row' && (
            <Badge tone={state.tone} dot>
              {state.label}
            </Badge>
          )}
          {ticket.hidden && <Badge tone="accent">Unlocked with your code</Badge>}
          {fewLeft(ticket) && <span className="text-meta font-semibold text-warning">Only {ticket.remaining} left</span>}
          {soldOut && <span className="text-meta font-semibold text-ink">Join the waitlist</span>}
        </div>
      </div>

      {layout === 'row' && (
        <div className="hidden shrink-0 text-right sm:block">
          <Price price={ticket.price} discounted={discounted} size="md" />
        </div>
      )}

      {layout === 'card' && selected && (
        <motion.span
          layoutId={`${name}-check`}
          transition={springSnappy}
          className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-accent text-on-accent shadow-raised"
          aria-hidden
        >
          <Check size={14} weight="bold" />
        </motion.span>
      )}
    </label>
  );
}
