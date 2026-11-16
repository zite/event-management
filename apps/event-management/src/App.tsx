import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { PencilSimpleLine, Sparkle } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { seedDemo } from 'zitejs/api';
import { EVENT } from '@project/shared/event';
import { EventMark, Spinner, Toaster, TooltipProvider, pageEnter } from '@project/shared/ui';
import { SECTIONS, Shell, type SectionId } from './components/Shell';
import { AgendaPage } from './features/agenda/AgendaPage';
import { AttendeesPage } from './features/attendees/AttendeesPage';
import { FeedbackPage } from './features/feedback/FeedbackPage';
import { MessagesPage } from './features/messages/MessagesPage';
import { OverviewPage } from './features/overview/OverviewPage';
import { useOverview } from './features/overview/queries';
import { PlanningPage } from './features/planning/PlanningPage';
import { SpeakersPage } from './features/speakers/SpeakersPage';
import { SponsorsPage } from './features/sponsors/SponsorsPage';
import { TicketsPage } from './features/tickets/TicketsPage';
import { useRoute } from './lib/router';
import { errorText } from '@project/shared/errors';

const PAGES: Record<SectionId, () => JSX.Element> = {
  overview: OverviewPage,
  attendees: AttendeesPage,
  tickets: TicketsPage,
  agenda: AgendaPage,
  speakers: SpeakersPage,
  sponsors: SponsorsPage,
  messages: MessagesPage,
  planning: PlanningPage,
  feedback: FeedbackPage,
};

const SCRATCH_KEY = 'event-management:start-from-scratch';

/**
 * An empty database gets a choice instead of an automatic seed: a team that
 * cleared the demo data on purpose must never see it come back.
 */
function useEmptyWorkspace() {
  const queryClient = useQueryClient();
  const overview = useOverview();
  const [scratch, setScratch] = useState(() => {
    try {
      return localStorage.getItem(SCRATCH_KEY) === '1';
    } catch {
      return false;
    }
  });
  const seed = useMutation({
    mutationFn: () => seedDemo({}),
    onSuccess: r => {
      queryClient.invalidateQueries();
      if (r.created > 0) toast.success('Demo event loaded');
    },
    onError: e => toast.error(errorText(e, 'The demo event didn’t load')),
  });
  const startFromScratch = () => {
    try {
      localStorage.setItem(SCRATCH_KEY, '1');
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
    setScratch(true);
  };
  const showWelcome = overview.data?.isEmpty === true && !scratch;
  return { showWelcome, seed, startFromScratch };
}

function Welcome({ seed, onScratch }: { seed: ReturnType<typeof useEmptyWorkspace>['seed']; onScratch: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6 py-16">
      <motion.div variants={pageEnter} initial="hidden" animate="show" className="flex w-full max-w-lg flex-col items-center text-center">
        <EventMark size="xl" className={seed.isPending ? 'animate-pulse-ring' : undefined} />
        <h1 className="mt-6 text-balance font-display text-display font-semibold text-ink">Welcome to {EVENT.name}</h1>
        <p className="mt-3 text-pretty text-body text-ink-2">
          Your workspace is empty. Load a demo event to see every screen working with realistic data, or start with a clean slate and add your own.
        </p>
        <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
          <button
            onClick={() => seed.mutate()}
            disabled={seed.isPending}
            className="group flex flex-col items-start gap-1 rounded-lg border border-accent/40 bg-card p-5 text-left shadow-raised transition hover:border-accent disabled:opacity-80"
          >
            <span className="flex items-center gap-2 text-title text-ink">
              {seed.isPending ? <Spinner className="size-4 text-accent" /> : <Sparkle size={18} weight="fill" className="text-accent" />}
              {seed.isPending ? 'Loading the demo…' : 'Load the demo event'}
            </span>
            <span className="text-meta text-ink-3">A two-day summit with 26 sessions, 9 speakers, 7 sponsors and 60 attendees.</span>
          </button>
          <button
            onClick={onScratch}
            disabled={seed.isPending}
            className="flex flex-col items-start gap-1 rounded-lg border border-line-strong bg-card p-5 text-left transition hover:border-control hover:bg-hover disabled:opacity-60"
          >
            <span className="flex items-center gap-2 text-title text-ink">
              <PencilSimpleLine size={18} className="text-ink-2" />
              Start from scratch
            </span>
            <span className="text-meta text-ink-3">Begin with empty tables and set up tickets, the agenda and speakers yourself.</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const { showWelcome, seed, startFromScratch } = useEmptyWorkspace();
  const section = (SECTIONS.some(s => s.id === route.segments[0]) ? route.segments[0] : 'overview') as SectionId;
  const Page = PAGES[section];

  useEffect(() => {
    const label = SECTIONS.find(s => s.id === section)?.label;
    document.title = `${label ? `${label} · ` : ''}${EVENT.name}`;
  }, [section]);

  return (
    <TooltipProvider>
      {showWelcome ? (
        <Welcome seed={seed} onScratch={startFromScratch} />
      ) : (
        <Shell active={section}>
          {/* Enter-only: an exiting page that stayed mounted could still run its route effects. */}
          <motion.div key={section} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}>
            <Page />
          </motion.div>
        </Shell>
      )}
      <Toaster />
    </TooltipProvider>
  );
}
