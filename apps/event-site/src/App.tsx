import { MotionConfig, motion } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster, TooltipProvider, pageEnter } from '@project/shared/ui';
import { NotFound } from './components/NotFound';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { AgendaPage } from './features/agenda/AgendaPage';
import { FaqPage } from './features/faq/FaqPage';
import { HomePage } from './features/home/HomePage';
import { PortalPage } from './features/portal/PortalPage';
import { RequireAuth } from './features/portal/RequireAuth';
import { RegisterPage } from './features/register/RegisterPage';
import { SpeakerPage } from './features/speakers/SpeakerPage';
import { SpeakersPage } from './features/speakers/SpeakersPage';
import { SponsorPage } from './features/sponsor/SponsorPage';
import { SponsorsPage } from './features/sponsors/SponsorsPage';
import { TicketPage } from './features/ticket/TicketPage';
import { VenuePage } from './features/venue/VenuePage';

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

export default function App() {
  return (
    <BrowserRouter>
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
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/agenda" element={<AgendaPage />} />
                <Route path="/speakers" element={<SpeakersPage />} />
                <Route path="/speakers/:id" element={<SpeakerPage />} />
                <Route path="/sponsors" element={<SponsorsPage />} />
                <Route path="/sponsor" element={<SponsorPage />} />
                <Route path="/venue" element={<VenuePage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/ticket/:code" element={<TicketPage />} />
                <Route
                  path="/portal/*"
                  element={
                    <RequireAuth>
                      <PortalPage />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Page>
            <SiteFooter />
          </div>
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
