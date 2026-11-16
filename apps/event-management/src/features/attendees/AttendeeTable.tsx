import { ArrowDown, ArrowUp, ArrowsDownUp } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'framer-motion';
import { fmtDate, fmtDateTime, fmtMoney, fmtRelative, fmtTime } from '@project/shared/format';
import { Avatar, StatusBadge, Tooltip, cn, easeOutExpo, table } from '@project/shared/ui';
import type { AttendeeFilters, AttendeeRow } from './queries';

type SortKey = 'name' | 'registered';

function SortHeader({
  label,
  column,
  filters,
  onSort,
  className,
}: {
  label: string;
  column: SortKey;
  filters: AttendeeFilters;
  onSort: (sort: SortKey, dir: 'asc' | 'desc') => void;
  className?: string;
}) {
  const sort = filters.sort ?? 'registered';
  const dir = filters.dir ?? (sort === 'name' ? 'asc' : 'desc');
  const active = sort === column;
  const next = active ? (dir === 'asc' ? 'desc' : 'asc') : column === 'name' ? 'asc' : 'desc';
  const Icon = !active ? ArrowsDownUp : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={cn(table.th, className)} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(column, next)}
        className={cn(
          '-mx-1.5 inline-flex h-7 items-center gap-1 rounded-xs px-1.5 uppercase transition-colors hover:bg-hover hover:text-ink focus-visible:shadow-focus focus-visible:outline-none',
          active && 'text-ink',
        )}
      >
        {label}
        <Icon size={12} weight="bold" className={cn(!active && 'text-ink-3')} />
      </button>
    </th>
  );
}

function checkedInLabel(iso: string | null) {
  if (!iso) return null;
  const sameDay = fmtDate(iso) === fmtDate(new Date().toISOString());
  return sameDay ? fmtTime(iso) : fmtDateTime(iso);
}

export function AttendeeTable({
  rows,
  filters,
  selectedId,
  onOpen,
  hrefFor,
  onSort,
  animateFrom,
}: {
  rows: AttendeeRow[];
  filters: AttendeeFilters;
  selectedId?: string;
  onOpen: (id: string) => void;
  hrefFor: (id: string) => string;
  onSort: (sort: SortKey, dir: 'asc' | 'desc') => void;
  /** Rows before this index were already on screen; only the rest animate in. */
  animateFrom: number;
}) {
  const reduce = useReducedMotion();

  return (
    <div className={table.wrap}>
      <table className={cn(table.table, 'min-w-[1040px] table-fixed')}>
        <thead>
          <tr>
            <SortHeader label="Name" column="name" filters={filters} onSort={onSort} className="w-[29%]" />
            <th className={cn(table.th, 'w-[16%]')}>Ticket</th>
            <th className={cn(table.th, 'w-[12%]')}>Status</th>
            <th className={cn(table.th, 'w-[15%]')}>Payment</th>
            <SortHeader label="Registered" column="registered" filters={filters} onSort={onSort} className="w-[11%]" />
            <th className={cn(table.th, 'w-[9%]')}>Checked in</th>
            <th className={cn(table.th, 'w-[124px]')}>Code</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a, i) => {
            const fresh = i >= animateFrom;
            const selected = a.id === selectedId;
            return (
              <motion.tr
                key={a.id}
                initial={fresh && !reduce ? { opacity: 0, y: 4 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: easeOutExpo, delay: fresh ? Math.min(i - animateFrom, 14) * 0.03 : 0 }}
                aria-selected={selected || undefined}
                onClick={() => onOpen(a.id)}
                className={cn(
                  table.tr,
                  'cursor-pointer focus-within:bg-hover/70',
                  selected && 'bg-accent/[0.08] hover:bg-accent/[0.08]',
                )}
              >
                <td className={table.td}>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={a.fullName} size="sm" />
                    <div className="min-w-0">
                      <a
                        href={hrefFor(a.id)}
                        onClick={e => e.stopPropagation()}
                        className="block truncate rounded-xs font-semibold text-ink focus-visible:shadow-focus focus-visible:outline-none"
                      >
                        {a.fullName}
                      </a>
                      <div className="truncate text-meta text-ink-3">{a.email}</div>
                    </div>
                  </div>
                </td>
                <td className={cn(table.td, 'truncate text-ink-2')}>{a.ticketName ?? <span className="text-ink-3">No ticket</span>}</td>
                <td className={table.td}>
                  <StatusBadge status={a.status} />
                </td>
                <td className={table.td}>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.paymentStatus ?? 'Free'} />
                    {a.paymentStatus !== 'Free' && a.amountDue > 0 && <span className="tabular text-ink-2">{fmtMoney(a.amountDue)}</span>}
                  </div>
                </td>
                <td className={cn(table.td, 'whitespace-nowrap text-ink-2')}>
                  {a.registeredAt ? (
                    <Tooltip content={`${fmtDate(a.registeredAt)}, ${fmtTime(a.registeredAt)}`}>
                      <span className="tabular">{fmtRelative(a.registeredAt)}</span>
                    </Tooltip>
                  ) : (
                    <span className="text-ink-3">–</span>
                  )}
                </td>
                <td className={cn(table.td, 'tabular whitespace-nowrap')}>
                  {a.checkedInAt ? <span className="text-ink">{checkedInLabel(a.checkedInAt)}</span> : <span className="text-ink-3">–</span>}
                </td>
                <td className={cn(table.td, 'whitespace-nowrap font-mono text-meta tracking-wide text-ink-2')}>{a.code}</td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
