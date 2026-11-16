import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    notify => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export type DoorLayout = 'phone' | 'tall' | 'wide';

/**
 * Landscape tablets (and phones turned sideways) get scan and the arrivals
 * list side by side; tall portrait tablets stack them; phones show one pane.
 */
export function useDoorLayout(): DoorLayout {
  const wide = useMediaQuery('(orientation: landscape) and (min-width: 768px)');
  const tall = useMediaQuery('(orientation: portrait) and (min-width: 700px) and (min-height: 960px)');
  return wide ? 'wide' : tall ? 'tall' : 'phone';
}

/** Phones get no autofocus, so the keyboard doesn't cover the list. */
export function useHasRoomForKeyboard(): boolean {
  return useMediaQuery('(min-width: 768px)');
}
