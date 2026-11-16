import { ArrowClockwise, Browser, Camera, CameraSlash, Flashlight, MagnifyingGlass, VideoCameraSlash, type Icon } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button, cn, easeOutExpo, springSnappy } from '@project/shared/ui';
import { devParam } from '../../lib/dev';
import { Scanner, type CameraFailure } from './Scanner';

type CameraState = 'checking' | 'asking' | 'starting' | 'live' | CameraFailure;

const FORCEABLE: CameraState[] = ['checking', 'asking', 'starting', 'denied', 'nocamera', 'busy', 'unsupported'];

/** Decides whether to open the camera, and turns every way it can fail into a state. */
function useCamera() {
  const forced = devParam('camera') as CameraState | null;
  const [state, setState] = useState<CameraState>(forced && FORCEABLE.includes(forced) ? forced : 'checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (forced && FORCEABLE.includes(forced)) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setState('unsupported');
      return;
    }
    let status: PermissionStatus | null = null;
    let cancelled = false;
    setState('checking');
    if (!navigator.permissions?.query) {
      setState('starting');
      return;
    }
    navigator.permissions
      .query({ name: 'camera' as PermissionName })
      .then(s => {
        if (cancelled) return;
        status = s;
        setState(s.state === 'denied' ? 'denied' : s.state === 'prompt' ? 'asking' : 'starting');
        s.onchange = () => {
          if (s.state === 'granted') setAttempt(a => a + 1);
          if (s.state === 'denied') setState('denied');
        };
      })
      // Firefox can't query camera permission; just ask.
      .catch(() => !cancelled && setState('starting'));
    return () => {
      cancelled = true;
      if (status) status.onchange = null;
    };
  }, [attempt, forced]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  const opensCamera = !forced && (state === 'asking' || state === 'starting' || state === 'live');
  return { state, setState, retry, attempt, opensCamera };
}

export function ScanPanel({
  paused,
  lookingUp,
  onScan,
  onSearch,
  className,
}: {
  paused: boolean;
  lookingUp: string | null;
  onScan: (value: string) => void;
  onSearch: () => void;
  className?: string;
}) {
  const camera = useCamera();
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const torchSupported = !!track?.getCapabilities?.().torch;

  const onLive = useCallback(
    (t: MediaStreamTrack | null) => {
      setTrack(t);
      setTorchOn(false);
      camera.setState('live');
    },
    [camera.setState],
  );
  const onFailure = useCallback((reason: CameraFailure) => camera.setState(reason), [camera.setState]);

  const toggleTorch = () => {
    if (!track) return;
    const next = !torchOn;
    track
      .applyConstraints({ advanced: [{ torch: next }] })
      .then(() => setTorchOn(next))
      .catch(() => setTorchOn(false));
  };

  const live = camera.state === 'live';
  const screen = camera.state === 'live' ? null : camera.state;

  return (
    <div className={cn('flex min-h-0 flex-col gap-3', className)}>
      <div className="relative isolate min-h-0 flex-1 overflow-hidden rounded-2xl bg-sunken ring-1 ring-line">
        {camera.opensCamera && (
          <Scanner
            key={camera.attempt}
            paused={paused || !live}
            onScan={onScan}
            onLive={onLive}
            onFailure={onFailure}
            className={cn('absolute inset-0 size-full object-cover transition-opacity duration-500', live ? 'opacity-100' : 'opacity-0')}
          />
        )}

        {live && <Reticle scanning={!paused} found={!!lookingUp} />}

        <AnimatePresence mode="wait" initial={false}>
          {screen && (
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: easeOutExpo } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="absolute inset-0 overflow-y-auto"
            >
              <CameraScreen state={screen} onRetry={camera.retry} onSearch={onSearch} />
            </motion.div>
          )}
        </AnimatePresence>

        {live && torchSupported && (
          <button
            type="button"
            onClick={toggleTorch}
            aria-pressed={torchOn}
            aria-label={torchOn ? 'Turn off the flashlight' : 'Turn on the flashlight'}
            className={cn(
              'absolute right-3 top-3 z-10 grid size-14 place-items-center rounded-full backdrop-blur-md transition-colors',
              torchOn ? 'bg-ink text-paper' : 'bg-paper/60 text-ink hover:bg-paper/80',
            )}
          >
            <Flashlight size={24} weight={torchOn ? 'fill' : 'regular'} />
          </button>
        )}
      </div>

      <ScanHint state={camera.state} lookingUp={lookingUp} />
    </div>
  );
}

function ScanHint({ state, lookingUp }: { state: CameraState; lookingUp: string | null }) {
  if (state !== 'live' && !lookingUp) return null;
  const text: ReactNode = lookingUp ? (
    <>
      Looking up <span className="font-mono font-medium text-ink">{lookingUp.toUpperCase()}</span>
    </>
  ) : (
    'Hold the QR code on their ticket inside the frame'
  );
  return (
    <p className="flex min-h-6 items-center justify-center gap-2 text-center text-body text-ink-2" aria-live="polite">
      {lookingUp && <span className="size-2 animate-pulse rounded-full bg-success" aria-hidden />}
      <span className="truncate">{text}</span>
    </p>
  );
}

const RETICLE = 0.72;
const RADIUS = 28;

/** The frame's size, so the dimmed surround can be cut to the exact target square. */
function useBoxSize() {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);
  return { ref: setNode, ...size };
}

/** The target square: dims everything around it, breathing corners, a sweeping line. */
function Reticle({ scanning, found }: { scanning: boolean; found: boolean }) {
  const reduce = useReducedMotion();
  const box = useBoxSize();
  const side = Math.min(box.w, box.h) * RETICLE;
  const x = (box.w - side) / 2;
  const y = (box.h - side) / 2;
  const r = RADIUS;
  // An even-odd path (whole frame minus a rounded square) dims the surround on every engine;
  // huge box-shadow and outline spreads lose the rounded corners in some renderers.
  const hole = `M${x + r} ${y}H${x + side - r}A${r} ${r} 0 0 1 ${x + side} ${y + r}V${y + side - r}A${r} ${r} 0 0 1 ${x + side - r} ${y + side}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + side - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  const corner = 'absolute size-12 border-current';
  return (
    <div ref={box.ref} className="pointer-events-none absolute inset-0 grid place-items-center">
      {side > 0 && (
        <svg className="absolute inset-0 size-full" aria-hidden>
          <path fillRule="evenodd" fill="black" fillOpacity={0.42} d={`M0 0H${box.w}V${box.h}H0Z${hole}`} />
        </svg>
      )}
      <motion.div
        className={cn('relative aspect-square transition-colors duration-300', found ? 'text-success' : 'text-ink')}
        style={{ width: side || undefined, borderRadius: r }}
        animate={found ? { scale: 0.94 } : reduce || !scanning ? { scale: 1 } : { scale: [1, 1.025, 1] }}
        transition={found ? springSnappy : { duration: 2.4, ease: 'easeInOut', repeat: Infinity }}
      >
        <span className={cn(corner, 'left-0 top-0 rounded-tl-[28px] border-l-[5px] border-t-[5px]')} />
        <span className={cn(corner, 'right-0 top-0 rounded-tr-[28px] border-r-[5px] border-t-[5px]')} />
        <span className={cn(corner, 'bottom-0 left-0 rounded-bl-[28px] border-b-[5px] border-l-[5px]')} />
        <span className={cn(corner, 'bottom-0 right-0 rounded-br-[28px] border-b-[5px] border-r-[5px]')} />
        {scanning && !found && (
          <div className="absolute inset-3 overflow-hidden rounded-[20px]">
            <div className="absolute inset-0 animate-scan-line bg-gradient-to-b from-transparent via-transparent to-accent/25">
              <div className="absolute inset-x-0 bottom-0 h-0.5 bg-accent shadow-[0_0_14px_2px_rgb(var(--accent)/0.7)]" />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

type Screen = {
  icon: Icon;
  title: string;
  body: ReactNode;
  steps?: string[];
  retry?: boolean;
  search?: boolean;
  waiting?: boolean;
};

const SCREENS: Record<Exclude<CameraState, 'live'>, Screen> = {
  checking: { icon: Camera, title: 'Starting the camera', body: 'This takes a second.', waiting: true },
  starting: { icon: Camera, title: 'Starting the camera', body: 'This takes a second.', waiting: true },
  asking: {
    icon: Camera,
    title: 'Allow the camera',
    body: 'Your browser is asking to use the camera so you can scan tickets. Tap Allow.',
    waiting: true,
    search: true,
  },
  denied: {
    icon: CameraSlash,
    title: 'Camera access is off',
    body: 'Check-in needs the camera to scan tickets. To turn it on:',
    steps: [
      'Tap the icon at the left of the address bar (aA on iPhone).',
      'Open the site settings and set Camera to Allow.',
      'Come back here and tap Try again.',
    ],
    retry: true,
    search: true,
  },
  nocamera: {
    icon: VideoCameraSlash,
    title: 'No camera found',
    body: 'This device has no camera we can use. Find people by name or code instead, or open Check-in on a phone.',
    retry: true,
    search: true,
  },
  busy: {
    icon: Camera,
    title: 'The camera is busy',
    body: 'Another app or tab is using it. Close that, then try again.',
    retry: true,
    search: true,
  },
  unsupported: {
    icon: Browser,
    title: 'This browser can’t scan',
    body: 'Open Check-in in Safari or Chrome to scan tickets. You can still find people by name or code here.',
    search: true,
  },
};

function CameraScreen({ state, onRetry, onSearch }: { state: Exclude<CameraState, 'live'>; onRetry: () => void; onSearch: () => void }) {
  const s = SCREENS[state];
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-5 px-6 py-8 text-center">
      <span
        className={cn(
          'grid size-16 shrink-0 place-items-center rounded-full bg-card text-ink-2 ring-1 ring-line',
          s.waiting && 'animate-pulse-ring text-ink',
        )}
      >
        <s.icon size={30} weight="duotone" />
      </span>
      <div className="flex max-w-sm flex-col gap-2">
        <h2 className="text-balance font-display text-display-sm font-semibold text-ink">{s.title}</h2>
        <p className="text-pretty text-body text-ink-2">{s.body}</p>
      </div>
      {s.steps && (
        <ol className="flex w-full max-w-sm flex-col gap-2 text-left">
          {s.steps.map((step, i) => (
            <li key={step} className="flex items-start gap-3 rounded-lg bg-card px-4 py-3 text-ui text-ink ring-1 ring-line">
              <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-ink text-meta font-semibold text-paper">{i + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      )}
      {(s.retry || s.search) && (
        <div className="flex w-full max-w-sm flex-col gap-2 sm:flex-row">
          {s.retry && (
            <Button size="xl" variant="secondary" className="w-full sm:w-auto sm:flex-1" icon={<ArrowClockwise size={20} />} onClick={onRetry}>
              Try again
            </Button>
          )}
          {s.search && (
            <Button
              size="xl"
              variant={s.waiting ? 'ghost' : 'inverse'}
              className={cn('w-full sm:w-auto sm:flex-1', s.waiting && 'h-12 text-body')}
              icon={<MagnifyingGlass size={20} />}
              onClick={onSearch}
            >
              {s.waiting ? 'Search by name instead' : 'Search instead'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
