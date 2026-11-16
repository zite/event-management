import type { Transition, Variants } from 'framer-motion';

export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

export const springSoft: Transition = { type: 'spring', stiffness: 380, damping: 34, mass: 0.8 };
export const springSnappy: Transition = { type: 'spring', stiffness: 520, damping: 38 };

/** Page-level enter: a short rise. */
export const pageEnter: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: easeOutExpo } },
};

/** Parent of a staggered list. */
export const listStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03, delayChildren: 0.04 } },
};

/** Child of a staggered list. */
export const listItem: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.36, ease: easeOutExpo } },
};

/** Section that reveals when it scrolls into view (Event Site). */
export const reveal: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOutExpo } },
};
