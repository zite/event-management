import { useLayoutEffect } from 'react';
import { EVENT } from '@project/shared/event';
import { Toaster, TooltipProvider } from '@project/shared/ui';
import { DoorPage } from './features/door/DoorPage';

/** Matches --paper in the dark theme, so the phone's browser chrome blends in. */
const DARK_PAPER = '#12110e';

export default function App() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    document.title = `Check-in · ${EVENT.name}`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = DARK_PAPER;
    return () => root.classList.remove('dark');
  }, []);

  return (
    <TooltipProvider>
      <DoorPage />
      <Toaster theme="dark" />
    </TooltipProvider>
  );
}
