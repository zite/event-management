import { CloudSlash, HourglassMedium, WifiSlash, type Icon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn, easeOutExpo } from '@project/shared/ui';
import { useHealth, type Health } from '../lib/network';

const COPY: Record<Exclude<Health, 'ok'>, { icon: Icon; text: string; tone: 'warning' | 'danger' }> = {
  slow: { icon: HourglassMedium, text: 'Slow connection. Still working on it.', tone: 'warning' },
  unreachable: { icon: CloudSlash, text: 'Can’t reach the server. Check-ins won’t save until it’s back.', tone: 'danger' },
  offline: { icon: WifiSlash, text: 'You’re offline. Reconnect to keep checking people in.', tone: 'danger' },
};

export function NetworkBanner() {
  const health = useHealth();
  const c = health === 'ok' ? null : COPY[health];
  return (
    <AnimatePresence initial={false}>
      {c && (
        <motion.div
          key={health}
          role="status"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: easeOutExpo }}
          className="shrink-0 overflow-hidden"
        >
          <div
            className={cn(
              'flex min-h-10 items-center justify-center gap-2 px-4 py-2 text-center text-ui font-medium',
              c.tone === 'warning' ? 'bg-warning/15 text-warning' : 'bg-danger/15 text-danger',
            )}
          >
            <c.icon size={18} className="shrink-0" />
            {c.text}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
