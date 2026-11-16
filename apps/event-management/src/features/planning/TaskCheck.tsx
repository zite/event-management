import { motion, useReducedMotion } from 'framer-motion';
import { cn, springSnappy } from '@project/shared/ui';

/**
 * The round checkbox on a task row. Checking it fills the circle and draws the
 * tick; "In progress" shows as a half-filled circle.
 */
export function TaskCheck({
  done,
  inProgress,
  onToggle,
  label,
  disabled,
}: {
  done: boolean;
  inProgress: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? `Mark “${label}” as not done` : `Mark “${label}” as done`}
      title={inProgress && !done ? 'In progress' : undefined}
      disabled={disabled}
      onClick={e => {
        e.stopPropagation();
        onToggle();
      }}
      className="relative z-10 -m-2 grid size-9 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:[&>span]:shadow-focus disabled:opacity-60"
    >
      <motion.span
        key={done ? 'done' : 'open'}
        initial={reduce || !done ? false : { scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={springSnappy}
        className={cn(
          'relative grid size-[22px] place-items-center overflow-hidden rounded-full border-[1.5px] transition-colors duration-200',
          done ? 'border-success bg-success text-on-accent' : 'border-control bg-card group-hover/row:border-ink-3',
        )}
      >
        {!done && inProgress && <span className="absolute inset-y-0 left-0 w-1/2 bg-ink-3/45" aria-hidden />}
        {done && (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden>
            <motion.path
              d="M3.5 8.5l3 3 6-7"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.28, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
        )}
      </motion.span>
    </button>
  );
}
