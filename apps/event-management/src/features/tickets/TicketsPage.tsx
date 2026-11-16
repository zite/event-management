import { ArrowDown, ArrowUp, DotsThree, PencilSimple, Plus, Ticket as TicketIcon, Trash, Users } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'sonner';
import { EVENT } from '@project/shared/event';
import { fmtDate, fmtMoney, fmtNumber, fmtShortDate, fmtTime } from '@project/shared/format';
import {
  Badge,
  Button,
  CapacityMeter,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Menu,
  PageHeader,
  Skeleton,
  StatusBadge,
  Tooltip,
  listItem,
  listStagger,
  pageEnter,
  springSoft,
  type MenuItem,
} from '@project/shared/ui';
import { Link } from '../../lib/router';
import { errorText } from '@project/shared/errors';
import { PromoCodes } from './PromoCodes';
import { TicketEditor } from './TicketEditor';
import { useDeleteTicket, useReorderTickets, useTickets, type Ticket } from './queries';

const at = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)} ${EVENT.timezoneLabel}`;

function salesWindow(t: Ticket): { text: string; detail: string | null } {
  const { salesStart: start, salesEnd: end } = t;
  if (!start && !end) return { text: 'Always on sale', detail: null };
  const detail = [start && `Opens ${at(start)}`, end && `Closes ${at(end)}`].filter(Boolean).join(' · ');
  if (start && end) return { text: `${fmtShortDate(start)} – ${fmtShortDate(end)}`, detail };
  if (start) return { text: `From ${fmtShortDate(start)}`, detail };
  return { text: `Until ${fmtShortDate(end)}`, detail };
}

function StateBadge({ t }: { t: Ticket }) {
  if (t.state === 'Not on sale' && t.salesStart)
    return (
      <Badge tone="info" dot>
        Opens {fmtShortDate(t.salesStart)}
      </Badge>
    );
  return <StatusBadge status={t.state} />;
}

function Label({ children }: { children: string }) {
  return <div className="mb-1 text-micro uppercase text-ink-3">{children}</div>;
}

function TicketRowItem({
  t,
  index,
  count,
  onEdit,
  onMove,
  onDelete,
}: {
  t: Ticket;
  index: number;
  count: number;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const sales = salesWindow(t);
  const menu: MenuItem[] = [
    { label: 'Edit', icon: <PencilSimple size={16} />, onSelect: onEdit },
    { label: 'Move up', icon: <ArrowUp size={16} />, onSelect: () => onMove(-1), disabled: index === 0 },
    { label: 'Move down', icon: <ArrowDown size={16} />, onSelect: () => onMove(1), disabled: index === count - 1 },
    { type: 'separator' },
    { label: 'Delete', icon: <Trash size={16} />, tone: 'danger', onSelect: onDelete },
  ];

  return (
    <motion.li
      layout
      variants={listItem}
      transition={springSoft}
      className="relative grid gap-x-8 gap-y-4 border-b border-line px-5 py-5 last:border-b-0 sm:px-6 lg:grid-cols-[minmax(0,1fr)_96px_260px_112px_32px] lg:items-center"
    >
      <div className="min-w-0 pr-10 lg:pr-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <button type="button" onClick={onEdit} className="rounded-xs text-left text-title text-ink hover:underline focus-visible:shadow-focus focus-visible:outline-none">
            {t.name}
          </button>
          <StateBadge t={t} />
          {t.visibility === 'Hidden' && (
            <Tooltip content="Only sold with a promo code linked to it">
              <span tabIndex={0} className="rounded-full focus-visible:shadow-focus focus-visible:outline-none">
                <Badge>Hidden</Badge>
              </span>
            </Tooltip>
          )}
        </div>
        {t.description && <p className="mt-1 line-clamp-2 max-w-xl text-ui text-ink-2">{t.description}</p>}
        <p className="mt-1.5 text-meta text-ink-3">
          <Tooltip content={sales.detail}>
            <span className="tabular">{sales.text}</span>
          </Tooltip>
          {t.checkedIn > 0 && ` · ${fmtNumber(t.checkedIn)} checked in`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:contents">
        <div>
          <Label>Price</Label>
          <div className="tabular font-display text-title font-semibold text-ink">{fmtMoney(t.price, { free: true })}</div>
        </div>
        <div className="lg:order-last lg:text-right">
          <Label>Revenue</Label>
          <div className="tabular text-ui font-semibold text-ink">{t.revenue > 0 ? fmtMoney(t.revenue) : <span className="font-normal text-ink-3">–</span>}</div>
        </div>
      </div>

      <div className="min-w-0">
        {t.quantity > 0 ? (
          <CapacityMeter sold={t.sold} capacity={t.quantity} waitlisted={t.waitlisted} />
        ) : (
          <div className="text-meta text-ink-2">
            <span className="tabular font-semibold text-ink">{fmtNumber(t.sold)}</span> sold · no limit
          </div>
        )}
        {t.waitlisted > 0 && (
          <Link to={`/attendees?status=Waitlisted&ticket=${t.id}`} className="mt-1 inline-flex items-center gap-1 text-meta font-semibold text-accent underline-offset-4 hover:underline">
            <Users size={14} weight="bold" />
            See the waitlist
          </Link>
        )}
      </div>

      <div className="absolute right-3 top-4 lg:static lg:order-last">
        <Menu
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${t.name}`}>
              <DotsThree size={18} weight="bold" />
            </Button>
          }
          items={menu}
        />
      </div>
    </motion.li>
  );
}

function TicketsSkeleton() {
  return (
    <Card aria-busy aria-label="Loading tickets">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="grid gap-6 border-b border-line px-6 py-6 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_96px_260px_112px_32px] lg:items-center">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72" />
          </div>
          <Skeleton className="h-5 w-14" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-2 w-full rounded-full" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="ml-auto h-4 w-16" />
          <span />
        </div>
      ))}
    </Card>
  );
}

export function TicketsPage() {
  const q = useTickets();
  const reorder = useReorderTickets();
  const del = useDeleteTicket();
  const [editor, setEditor] = useState<{ open: boolean; ticket: Ticket | null }>({ open: false, ticket: null });
  const [deleting, setDeleting] = useState<Ticket | null>(null);

  const tickets = q.data ?? [];
  const revenue = tickets.reduce((s, t) => s + t.revenue, 0);
  const sold = tickets.reduce((s, t) => s + t.sold, 0);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...tickets];
    const [item] = next.splice(index, 1);
    next.splice(index + dir, 0, item);
    reorder.mutate(next, { onError: err => toast.error(errorText(err)) });
  };

  const openNew = () => setEditor({ open: true, ticket: null });

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <PageHeader
        title="Tickets"
        description={
          q.data ? (
            `Revenue ${fmtMoney(Math.round(revenue))} · ${fmtNumber(sold)} ${sold === 1 ? 'seat' : 'seats'} sold`
          ) : (
            <span className="skeleton inline-block h-4 w-56 rounded-md align-middle" aria-label="Loading totals" />
          )
        }
        actions={
          <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={openNew}>
            New ticket
          </Button>
        }
      />

      <div className="flex flex-col gap-8">
        {q.isPending ? (
          <TicketsSkeleton />
        ) : q.isError ? (
          <Card>
            <ErrorState error={errorText(q.error)} onRetry={() => q.refetch()} />
          </Card>
        ) : tickets.length === 0 ? (
          <Card>
            <EmptyState
              className="px-5"
              icon={TicketIcon}
              title="No tickets yet"
              description="Tickets are what people register for. Add one to open registration on the Event Site."
              action={
                <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={openNew}>
                  New ticket
                </Button>
              }
            />
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <motion.ul variants={listStagger} initial="hidden" animate="show">
              {tickets.map((t, i) => (
                <TicketRowItem
                  key={t.id}
                  t={t}
                  index={i}
                  count={tickets.length}
                  onEdit={() => setEditor({ open: true, ticket: t })}
                  onMove={dir => move(i, dir)}
                  onDelete={() => setDeleting(t)}
                />
              ))}
            </motion.ul>
          </Card>
        )}

        <PromoCodes tickets={tickets} />
      </div>

      <TicketEditor open={editor.open} ticket={editor.ticket} onOpenChange={open => setEditor(e => ({ ...e, open }))} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={o => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'this ticket'}?`}
        description={
          deleting && deleting.sold + deleting.waitlisted > 0
            ? `${fmtNumber(deleting.sold + deleting.waitlisted)} ${deleting.sold + deleting.waitlisted === 1 ? 'person holds' : 'people hold'} this ticket, so it can’t be deleted until they’re cancelled or moved. To stop sales now, set it to Hidden.`
            : 'Nobody holds it, so no one is affected. Promo codes linked to it stop applying to it. This can’t be undone.'
        }
        confirmLabel="Delete ticket"
        pending={del.isPending}
        onConfirm={() =>
          deleting &&
          del.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(`${deleting.name} deleted`);
              setDeleting(null);
            },
            onError: err => {
              toast.error(errorText(err));
              setDeleting(null);
            },
          })
        }
      />
    </motion.div>
  );
}
