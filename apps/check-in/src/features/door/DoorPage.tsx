import { UserPlus } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Button, cn, easeOutExpo } from '@project/shared/ui';
import { ModeSwitch, type Mode } from '../../components/ModeSwitch';
import { NetworkBanner } from '../../components/NetworkBanner';
import { TopBar } from '../../components/TopBar';
import { devParam } from '../../lib/dev';
import { useDoorLayout } from '../../lib/useMediaQuery';
import { RecentPanel } from './RecentList';
import { ResultOverlay } from './ResultOverlay';
import { ScanPanel } from './ScanPanel';
import { SearchPanel } from './SearchPanel';
import { StatsSheet } from './StatsSheet';
import { useDoorFlow } from './useDoorFlow';
import { WalkInSheet } from './WalkInSheet';

/**
 * The one surface of the Check-in app. Phones show one pane at a time and
 * never scroll the page; tall tablets stack the arrivals under the scanner;
 * landscape screens put them side by side.
 */
export function DoorPage() {
  const layout = useDoorLayout();
  const flow = useDoorFlow();
  const [mode, setMode] = useState<Mode>(() => (devParam('mode') === 'search' ? 'search' : 'scan'));
  const [statsOpen, setStatsOpen] = useState(() => devParam('sheet') === 'stats');
  const [walkIn, setWalkIn] = useState<{ open: boolean; name?: string }>(() => ({ open: devParam('sheet') === 'walkin' }));

  useEffect(() => {
    const kind = devParam('demo');
    if (kind) void flow.demo(kind, devParam('code'));
    // Development review only; runs once on load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toSearch = useCallback(() => {
    flow.rescan();
    setMode('search');
  }, [flow.rescan]);

  const openWalkIn = useCallback((name?: string) => setWalkIn({ open: true, name }), []);
  const sheetOpen = statsOpen || walkIn.open;
  const scanPaused = !!flow.overlay || !!flow.lookingUp || sheetOpen || mode !== 'scan';

  const pane =
    mode === 'scan' ? (
      <ScanPanel paused={scanPaused} lookingUp={flow.lookingUp} onScan={flow.lookup} onSearch={toSearch} className="h-full" />
    ) : (
      <SearchPanel onOpen={flow.open} onCheckIn={flow.quickCheckIn} onLookupCode={flow.lookup} onWalkIn={openWalkIn} className="h-full" />
    );

  const walkInButton = (
    <Button
      size="xl"
      variant="primary"
      className="h-16 w-full shrink-0 rounded-xl text-[18px]"
      icon={<UserPlus size={22} weight="bold" />}
      onClick={() => openWalkIn()}
    >
      Walk-in
    </Button>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper">
      <TopBar onOpenStats={() => setStatsOpen(true)} />
      <NetworkBanner />

      <main
        className={cn(
          'mx-auto flex min-h-0 w-full flex-1 gap-4 px-4 pt-4 sm:px-6',
          layout === 'wide' ? 'max-w-[1400px] flex-row gap-6 pb-4' : 'flex-col',
          layout === 'tall' && 'max-w-[820px] gap-5 pt-6',
        )}
      >
        <div className={cn('flex min-h-0 flex-col gap-4', layout === 'wide' ? 'flex-[1.45]' : layout === 'tall' && mode === 'scan' ? 'flex-[1.2]' : 'flex-1')}>
          <ModeSwitch value={mode} onChange={setMode} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              className="min-h-0 flex-1"
              initial={{ opacity: 0, x: mode === 'scan' ? -12 : 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.28, ease: easeOutExpo }}
            >
              {pane}
            </motion.div>
          </AnimatePresence>
        </div>

        {layout === 'wide' ? (
          <aside className="flex min-h-0 w-[min(400px,38%)] shrink-0 flex-col gap-4">
            <RecentPanel className="flex-1" />
            {walkInButton}
          </aside>
        ) : layout === 'tall' && mode === 'scan' ? (
          <RecentPanel className="flex-1" />
        ) : null}
      </main>

      {layout !== 'wide' && <div className="mx-auto w-full shrink-0 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-6 md:max-w-[820px]">{walkInButton}</div>}

      <StatsSheet open={statsOpen} onOpenChange={setStatsOpen} />
      <WalkInSheet open={walkIn.open} initialName={walkIn.name} onOpenChange={open => setWalkIn(w => ({ ...w, open }))} onDone={flow.showWalkIn} />
      <ResultOverlay overlay={flow.overlay} onDismiss={flow.dismiss} onRetry={flow.rescan} onUndo={flow.undoCheckIn} onSearch={toSearch} undoPending={flow.undoPending} />
    </div>
  );
}
