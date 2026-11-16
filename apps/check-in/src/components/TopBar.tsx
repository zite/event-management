import { CaretRight } from '@phosphor-icons/react';
import { EVENT, eventDateRangeShort } from '@project/shared/event';
import { fmtNumber } from '@project/shared/format';
import { AnimatedNumber, EventMark, Skeleton } from '@project/shared/ui';
import { ArrivalMeter } from './ArrivalMeter';
import { useCheckinStats } from '../features/door/queries';

export function TopBar({ onOpenStats }: { onOpenStats: () => void }) {
  const stats = useCheckinStats();
  const s = stats.data;
  return (
    <header className="flex h-[72px] shrink-0 [@media(min-width:768px)_and_(min-height:640px)]:h-20 items-center gap-3 border-b border-line px-4 pt-[env(safe-area-inset-top)] sm:gap-4 sm:px-6">
      <EventMark size="md" className="[@media(min-width:768px)_and_(min-height:640px)]:size-11 [@media(min-width:768px)_and_(min-height:640px)]:rounded-[11px] [@media(min-width:768px)_and_(min-height:640px)]:text-[15px]" />
      <div className="min-w-0 flex-1">
        <div className="font-display text-title font-semibold leading-tight text-ink [@media(min-width:768px)_and_(min-height:640px)]:text-[20px]">Check-in</div>
        <div className="truncate text-meta text-ink-3">
          {EVENT.name}
          <span className="max-sm:hidden"> · {eventDateRangeShort()}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenStats}
        aria-label={s ? `${s.checkedIn} of ${s.confirmed} checked in. Open arrivals` : 'Open arrivals'}
        className="group -mr-2 flex min-h-14 items-center gap-1 rounded-lg py-1.5 pl-3 pr-1.5 transition-colors hover:bg-hover active:bg-pressed"
      >
        <span className="flex w-[150px] flex-col gap-1.5 sm:w-[190px] [@media(min-width:768px)_and_(min-height:640px)]:w-[230px]">
          <span className="flex items-baseline justify-end gap-1.5 whitespace-nowrap">
            {s ? (
              <>
                <span className="font-display text-display-sm font-semibold leading-none text-ink [@media(min-width:768px)_and_(min-height:640px)]:text-display">
                  <AnimatedNumber value={s.checkedIn} />
                </span>
                <span className="tabular font-display text-title font-medium leading-none text-ink-3 [@media(min-width:768px)_and_(min-height:640px)]:text-display-sm">/ {fmtNumber(s.confirmed)}</span>
                <span className="text-meta text-ink-2">checked in</span>
              </>
            ) : (
              <Skeleton className="h-6 w-32" />
            )}
          </span>
          <ArrivalMeter checkedIn={s?.checkedIn ?? 0} confirmed={s?.confirmed ?? 0} className="h-1" />
        </span>
        <CaretRight size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" />
      </button>
    </header>
  );
}
