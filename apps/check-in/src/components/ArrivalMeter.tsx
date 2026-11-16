import { motion, useReducedMotion } from 'framer-motion';
import { cn, easeOutExpo } from '@project/shared/ui';

/** Checked in vs confirmed, as one bar: arrived in success, still to come in the well. */
export function ArrivalMeter({ checkedIn, confirmed, className }: { checkedIn: number; confirmed: number; className?: string }) {
  const reduce = useReducedMotion();
  const ratio = confirmed > 0 ? Math.min(1, checkedIn / confirmed) : 0;
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line', className)}>
      <motion.div
        className="h-full rounded-full bg-success"
        initial={reduce ? false : { width: 0 }}
        animate={{ width: `${ratio * 100}%` }}
        transition={{ duration: 0.8, ease: easeOutExpo }}
      />
    </div>
  );
}
