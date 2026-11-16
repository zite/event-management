import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ArrowRight, List, Ticket, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { EVENT, eventDateRange } from '@project/shared/event';
import { Button, EventMark, cn, easeOutExpo, springSnappy } from '@project/shared/ui';

export const NAV = [
  { to: '/agenda', label: 'Agenda' },
  { to: '/speakers', label: 'Speakers' },
  { to: '/sponsors', label: 'Sponsors' },
  { to: '/venue', label: 'Venue' },
  { to: '/faq', label: 'FAQ' },
];

function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > px);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [px]);
  return past;
}

export function SiteHeader() {
  const condensed = useScrolledPast(24);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <>
      <header
        className={cn(
          'print-hide sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ease-out-expo',
          condensed ? 'border-line bg-paper/80 shadow-hairline backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-paper',
        )}
      >
        <div
          className={cn(
            'mx-auto flex max-w-page items-center gap-4 px-5 transition-[height] duration-300 ease-out-expo sm:px-8',
            condensed ? 'h-[60px]' : 'h-[76px]',
          )}
        >
          <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-md" aria-label={`${EVENT.name} home`}>
            <EventMark size="md" className={cn('transition-transform duration-300 ease-out-expo', condensed && 'scale-[0.86]')} />
            <span className="truncate font-display text-[18px] font-semibold tracking-[-0.025em] text-ink">{EVENT.name}</span>
          </Link>

          <nav aria-label="Main" className="ml-8 hidden items-center gap-1 lg:flex">
            {NAV.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn('relative rounded-md px-3 py-2 text-ui font-semibold transition-colors', isActive ? 'text-ink' : 'text-ink-2 hover:text-ink')
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <motion.span layoutId="nav-active" transition={springSnappy} className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-ink" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to="/portal">
                <Ticket size={18} />
                My ticket
              </Link>
            </Button>
            <Button asChild variant="primary" size="md">
              <Link to="/register">Register</Link>
            </Button>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <List size={20} />
            </Button>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  );
}

const MENU_LINKS = [...NAV, { to: '/sponsor', label: 'Become a sponsor' }];

function MobileMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-paper"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={{ duration: 0.25 }}
              >
                <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
                <div className="flex h-[76px] shrink-0 items-center justify-between px-5 sm:px-8">
                  <Link to="/" className="flex items-center gap-2.5" onClick={() => onOpenChange(false)}>
                    <EventMark size="md" />
                    <span className="font-display text-[18px] font-semibold tracking-[-0.025em] text-ink">{EVENT.name}</span>
                  </Link>
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon" aria-label="Close menu">
                      <X size={20} />
                    </Button>
                  </DialogPrimitive.Close>
                </div>

                <nav aria-label="Main" className="flex flex-1 flex-col px-5 pt-6 sm:px-8">
                  {MENU_LINKS.map((item, i) => (
                    <motion.div
                      key={item.to}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: easeOutExpo, delay: 0.05 + i * 0.04 }}
                    >
                      <NavLink
                        to={item.to}
                        onClick={() => onOpenChange(false)}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center justify-between border-b border-line py-4 font-display text-[34px] font-semibold leading-none tracking-[-0.035em]',
                            isActive ? 'text-ink' : 'text-ink-2',
                          )
                        }
                      >
                        {item.label}
                        <ArrowRight size={22} className="text-ink-3 transition-transform group-active:translate-x-1" />
                      </NavLink>
                    </motion.div>
                  ))}
                </nav>

                <motion.div
                  className="flex flex-col gap-3 px-5 pb-8 pt-10 sm:px-8"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: easeOutExpo, delay: 0.3 }}
                >
                  <Button asChild variant="primary" size="xl" className="w-full">
                    <Link to="/register" onClick={() => onOpenChange(false)}>
                      Register
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="xl" className="w-full">
                    <Link to="/portal" onClick={() => onOpenChange(false)}>
                      <Ticket size={20} />
                      My ticket
                    </Link>
                  </Button>
                  <p className="mt-3 text-center text-meta text-ink-3">
                    {eventDateRange()} · {EVENT.venue.name}, {EVENT.venue.city.split(',')[0]}
                  </p>
                </motion.div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
