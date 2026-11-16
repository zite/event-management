import { motion } from 'framer-motion';
import { Fragment, useMemo } from 'react';
import { fmtTime, fmtTimeRange } from '@project/shared/format';
import { AvatarStack, StatusBadge, cn, listItem, listStagger, table } from '@project/shared/ui';
import type { Session } from './queries';
import { styleForTrack } from './tracks';

export function SessionList({ sessions, onOpen }: { sessions: Session[]; onOpen: (id: string) => void }) {
  const groups = useMemo(() => {
    const map = new Map<string, Session[]>();
    for (const s of sessions) {
      const key = s.startsAt ?? '';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [sessions]);

  return (
    <div className={table.wrap}>
      <table className={cn(table.table, 'min-w-[860px]')}>
        <thead>
          <tr>
            <th className={cn(table.th, 'w-[148px]')}>Time</th>
            <th className={table.th}>Session</th>
            <th className={table.th}>Room</th>
            <th className={table.th}>Track</th>
            <th className={table.th}>Speakers</th>
            <th className={cn(table.th, 'w-[132px]')}>Status</th>
          </tr>
        </thead>
        <motion.tbody variants={listStagger} initial="hidden" animate="show">
          {groups.map(([start, items]) => (
            <Fragment key={start}>
              <motion.tr variants={listItem} className="border-b border-line bg-sunken/40">
                <td colSpan={6} className="h-9 px-5 text-micro uppercase text-ink-3">
                  <span className="tabular">{fmtTime(start)}</span>
                  <span className="ml-2 font-normal normal-case tracking-normal">· {items.length === 1 ? '1 session' : `${items.length} sessions`}</span>
                </td>
              </motion.tr>
              {items.map(s => {
                const ts = styleForTrack(s.track);
                return (
                  <motion.tr key={s.id} variants={listItem} className={cn(table.tr, 'cursor-pointer')} onClick={() => onOpen(s.id)}>
                    <td className={cn(table.td, 'tabular whitespace-nowrap text-ink-2')}>{fmtTimeRange(s.startsAt, s.endsAt)}</td>
                    <td className={cn(table.td, 'max-w-[320px]')}>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onOpen(s.id);
                        }}
                        className="block max-w-full truncate rounded-sm text-left font-semibold text-ink hover:underline focus-visible:shadow-focus focus-visible:outline-none"
                      >
                        {s.title}
                      </button>
                      <span className="block truncate text-meta text-ink-3">{s.type ?? 'Session'}</span>
                    </td>
                    <td className={cn(table.td, 'whitespace-nowrap', s.roomName ? 'text-ink' : 'text-ink-3')}>{s.roomName ?? 'No room'}</td>
                    <td className={cn(table.td, 'whitespace-nowrap')}>
                      <span className="inline-flex items-center gap-2">
                        <span className={cn('size-2 rounded-full', ts.dot)} aria-hidden />
                        {s.track ?? 'General'}
                      </span>
                    </td>
                    <td className={cn(table.td, 'max-w-[260px]')}>
                      {s.speakers.length ? (
                        <span className="flex min-w-0 items-center gap-2">
                          <AvatarStack people={s.speakers.map(sp => ({ name: sp.fullName, src: sp.headshot }))} size="xs" max={3} />
                          <span className="truncate text-ink-2">{s.speakers.map(sp => sp.fullName).join(', ')}</span>
                        </span>
                      ) : (
                        <span className="text-ink-3">None</span>
                      )}
                    </td>
                    <td className={cn(table.td, 'whitespace-nowrap')}>
                      <StatusBadge status={s.status} />
                    </td>
                  </motion.tr>
                );
              })}
            </Fragment>
          ))}
        </motion.tbody>
      </table>
    </div>
  );
}
