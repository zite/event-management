import type { ReactNode } from 'react';
import { cn } from '@project/shared/ui';

/** The Instrument Serif italic used for a word or two in display type. */
export function Serif({ children, className }: { children: ReactNode; className?: string }) {
  return <em className={cn('font-serif text-[1.06em] font-normal italic tracking-[-0.01em]', className)}>{children}</em>;
}

/**
 * Sets one phrase of a sentence in the serif italic. If the phrase isn't in
 * the text (someone edited the copy), the last two words carry the accent.
 */
export function Accent({ text, phrase, className }: { text: string; phrase?: string; className?: string }) {
  let at = phrase ? text.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  let length = phrase?.length ?? 0;
  if (at < 0) {
    const body = text.replace(/[.!?]+$/, '');
    const words = body.split(' ');
    const tail = words.slice(-2).join(' ');
    at = body.length - tail.length;
    length = tail.length;
  }
  return (
    <>
      {text.slice(0, at)}
      <Serif className={className}>{text.slice(at, at + length)}</Serif>
      {text.slice(at + length)}
    </>
  );
}
