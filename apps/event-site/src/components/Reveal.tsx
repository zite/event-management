import { motion, type HTMLMotionProps, type Variants } from 'framer-motion';
import { easeOutExpo, listItem, listStagger, reveal } from '@project/shared/ui';

const viewport = { once: true, margin: '0px 0px -80px 0px' } as const;

const delayed = (delay: number): Variants => ({
  hidden: reveal.hidden,
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOutExpo, delay } },
});

/** A block that rises into place the first time it scrolls into view. */
export function Reveal({ delay = 0, ...props }: HTMLMotionProps<'div'> & { delay?: number }) {
  return <motion.div variants={delay ? delayed(delay) : reveal} initial="hidden" whileInView="show" viewport={viewport} {...props} />;
}

/** A list whose children (RevealItem) stagger in when it scrolls into view. */
export function RevealList(props: HTMLMotionProps<'ul'>) {
  return <motion.ul variants={listStagger} initial="hidden" whileInView="show" viewport={viewport} {...props} />;
}

export function RevealItem(props: HTMLMotionProps<'li'>) {
  return <motion.li variants={listItem} {...props} />;
}
