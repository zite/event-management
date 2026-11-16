import { Plus } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useId, useState, type ReactNode } from 'react';
import { cn, easeOutExpo } from '@project/shared/ui';

/** One question and its answer, opening with a height animation. */
export function Disclosure({ question, children, defaultOpen = false }: { question: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border-b border-line">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(o => !o)}
          className="group flex w-full items-center justify-between gap-6 py-6 text-left"
        >
          <span className="font-display text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink sm:text-[22px]">{question}</span>
          <span
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink-2 transition-[transform,background-color,color] duration-300 ease-out-expo group-hover:bg-hover group-hover:text-ink',
              open && 'rotate-45 bg-ink text-paper group-hover:bg-ink group-hover:text-paper',
            )}
            aria-hidden
          >
            <Plus size={16} weight="bold" />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.36, ease: easeOutExpo }}
            className="overflow-hidden"
          >
            <div className="max-w-2xl pb-7 pr-12 text-pretty text-body text-ink-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
