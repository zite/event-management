import { EnvelopeSimple } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { fmtDateTime, fmtRelative, plural } from '@project/shared/format';
import { Card, CardHeader, EmptyState, ErrorState, Skeleton, Tooltip, cn, easeOutExpo } from '@project/shared/ui';
import { KindBadge } from './kinds';
import type { MessageRow } from './queries';

function HistorySkeleton() {
  return (
    <ul className="mt-4 divide-y divide-line border-t border-line" aria-busy aria-label="Loading messages">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="flex flex-col gap-2.5 px-5 py-4 sm:px-6">
          <span className="flex justify-between gap-6">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3.5 w-14" />
          </span>
          <span className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-3.5 w-1/3" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function History({
  messages,
  isPending,
  error,
  onRetry,
  freshId,
  onOpen,
}: {
  messages: MessageRow[] | undefined;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  freshId: string | null;
  onOpen: (m: MessageRow) => void;
}) {
  // Rows stagger in on first paint only; afterwards a new row just slides in at the top.
  const firstPaint = useRef(true);
  useEffect(() => {
    if (messages) {
      const t = setTimeout(() => (firstPaint.current = false), 600);
      return () => clearTimeout(t);
    }
  }, [messages]);

  return (
    <Card className="flex flex-col overflow-hidden lg:max-h-[calc(100dvh-108px)]">
      <CardHeader title="Sent" description={messages?.length ? `${plural(messages.length, 'message')} · newest first` : 'Everything sent from this event'} />
      {isPending ? (
        <HistorySkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : !messages?.length ? (
        <EmptyState compact icon={EnvelopeSimple} title="No messages yet" description="Announcements, reminders and invites you send are kept here." className="px-6" />
      ) : (
        <ul className="mt-4 min-h-0 flex-1 divide-y divide-line overflow-y-auto border-t border-line">
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.li
                key={m.id}
                layout="position"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: easeOutExpo, delay: firstPaint.current ? Math.min(i, 10) * 0.03 : 0 }}
              >
                <button
                  type="button"
                  onClick={() => onOpen(m)}
                  className={cn(
                    'flex w-full flex-col gap-1.5 px-5 py-3.5 text-left transition-colors duration-700 hover:bg-hover/70 focus-visible:bg-hover/70 focus-visible:outline-none sm:px-6',
                    freshId === m.id && 'bg-accent/[0.06]',
                  )}
                >
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="truncate text-ui font-semibold text-ink">{m.subject}</span>
                    <Tooltip content={fmtDateTime(m.sentAt)}>
                      <span className="tabular shrink-0 text-meta text-ink-3">{fmtRelative(m.sentAt)}</span>
                    </Tooltip>
                  </span>
                  <span className="flex min-w-0 items-center gap-2 text-meta text-ink-3">
                    <KindBadge kind={m.kind} />
                    <span className="min-w-0 truncate">{m.audience || 'No audience recorded'}</span>
                    <span aria-hidden>·</span>
                    <span className="tabular shrink-0">{plural(m.recipients, 'person', 'people')}</span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}
