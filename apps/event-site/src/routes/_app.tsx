import { MotionConfig, motion } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import { createFileRoute, Outlet, useLocation } from '@tanstack/react-router';
import { Toaster, TooltipProvider, pageEnter } from '@project/shared/ui';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';

/** New pages start at the top, unless the link points at a section. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function Page({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <motion.main key={pathname} id="main" variants={pageEnter} initial="hidden" animate="show" className="flex-1">
      {children}
    </motion.main>
  );
}

export const Route = createFileRoute('/_app')({ ssr: 'data-only', component: SiteLayout });

function SiteLayout() {
  return (
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <ScrollManager />
          <a
            href="#main"
            className="sr-only z-[60] rounded-md bg-ink px-3 py-2 text-ui font-semibold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <div className="flex min-h-dvh flex-col bg-paper">
            <SiteHeader />
            <Page>
              <Outlet />
            </Page>
            <SiteFooter />
          </div>
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
  );
}
