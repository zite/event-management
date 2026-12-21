import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Button, easeOutExpo } from '@project/shared/ui';
import { useTitle } from '../lib/useTitle';
import { Container } from './Section';

/** A designed dead end: what happened, and the one place worth going next. */
export function NotFound({
  title = 'This page wandered off',
  description = 'The link may be old, or the page has moved. The agenda and speakers are a good place to start again.',
  code = '404',
  action,
  children,
}: {
  title?: string;
  description?: ReactNode;
  code?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  useTitle(title);
  return (
    <Container className="flex min-h-[64vh] flex-col justify-center py-20">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: easeOutExpo }} className="max-w-3xl">
        <div className="font-display text-[96px] font-semibold leading-none tracking-[-0.06em] text-line-strong sm:text-[160px]" aria-hidden>
          {code}
        </div>
        <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1] tracking-[-0.04em] text-ink sm:text-[56px]">{title}</h1>
        <p className="mt-5 max-w-xl text-pretty text-[17px] leading-[27px] text-ink-2">{description}</p>
        {children}
        <div className="mt-8 flex flex-wrap gap-3">
          {action ?? (
            <>
              <Button asChild variant="secondary" size="lg">
                <Link to="/">Back to the home page</Link>
              </Button>
              <Button asChild variant="ghost" size="lg">
                <Link to="/agenda">See the agenda</Link>
              </Button>
            </>
          )}
        </div>
      </motion.div>
    </Container>
  );
}
