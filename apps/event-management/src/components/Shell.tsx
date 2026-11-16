import { ArrowUpRight, List } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useAuth } from 'zitejs/auth';
import { EVENT, daysUntilEvent, eventDateRangeShort, eventPhase } from '@project/shared/event';
import { Avatar, Button, EventMark, Menu, Tooltip, cn, springSnappy } from '@project/shared/ui';
import { Link, navigate } from '../lib/router';
import { useSiteUrl } from '../lib/useSiteUrl';

export const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'attendees', label: 'Attendees' },
  { id: 'tickets', label: 'Tickets' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'speakers', label: 'Speakers' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'messages', label: 'Messages' },
  { id: 'planning', label: 'Planning' },
  { id: 'feedback', label: 'Feedback' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

function CountdownPill() {
  const phase = eventPhase();
  const days = daysUntilEvent();
  const label = phase === 'live' ? 'Happening now' : phase === 'over' ? 'Event wrapped' : days === 1 ? '1 day to go' : `${days} days to go`;
  return (
    <span
      className={cn(
        'hidden h-8 items-center gap-2 whitespace-nowrap rounded-full px-3 text-meta font-semibold xl:inline-flex',
        phase === 'live' ? 'bg-success/10 text-success' : 'bg-sunken text-ink-2 ring-1 ring-inset ring-line',
      )}
    >
      <span className={cn('size-1.5 rounded-full', phase === 'live' ? 'animate-pulse bg-success' : 'bg-accent')} />
      <span className="tabular">{label}</span>
    </span>
  );
}

export function Shell({ active, children }: { active: string; children: ReactNode }) {
  const { user } = useAuth();
  const siteUrl = useSiteUrl();
  const name = user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'You';

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md supports-[backdrop-filter]:bg-paper/75">
        <div className="mx-auto flex h-[60px] max-w-page items-center gap-3 px-5 sm:px-8">
          <Link to="/overview" className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-md pr-2">
            <EventMark size="md" />
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">{EVENT.name}</span>
              <span className="truncate text-meta text-ink-3">{eventDateRangeShort()}</span>
            </span>
          </Link>

          <nav className="ml-2 hidden items-center lg:flex" aria-label="Sections">
            {SECTIONS.map(s => {
              const isActive = s.id === active;
              return (
                <Link
                  key={s.id}
                  to={`/${s.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex h-9 items-center rounded-md px-3 text-ui font-semibold transition-colors',
                    isActive ? 'text-ink' : 'text-ink-3 hover:text-ink',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={springSnappy}
                      className="absolute inset-0 rounded-md bg-card shadow-[0_1px_2px_rgb(var(--shadow)/0.10),0_0_0_1px_rgb(var(--line))]"
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="lg:hidden">
            <Menu
              align="start"
              trigger={
                <Button variant="ghost" size="sm" icon={<List size={18} />}>
                  {SECTIONS.find(s => s.id === active)?.label ?? 'Menu'}
                </Button>
              }
              items={SECTIONS.map(s => ({ label: s.label, onSelect: () => navigate(`/${s.id}`) }))}
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <CountdownPill />
            {siteUrl && (
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <a href={siteUrl} target="_blank" rel="noreferrer">
                  View site
                  <ArrowUpRight size={14} weight="bold" />
                </a>
              </Button>
            )}
            <Tooltip content={user?.email}>
              <span>
                <Avatar name={name} src={user?.image ?? null} size="sm" />
              </span>
            </Tooltip>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-page px-5 pb-24 sm:px-8">{children}</main>
    </div>
  );
}
