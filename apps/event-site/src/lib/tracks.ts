import { pigmentFor } from '@project/shared/format';

const KNOWN = ['Product', 'Engineering', 'Design', 'Leadership', 'General'];

type Pigment = 1 | 2 | 3 | 4 | 5;

/** Tailwind needs whole class names, so each pigment's classes are spelled out. */
const STYLES: Record<Pigment, { rule: string; dot: string; wash: string; ring: string }> = {
  1: { rule: 'bg-track-1', dot: 'bg-track-1', wash: 'bg-track-1/[0.06]', ring: 'ring-track-1/40' },
  2: { rule: 'bg-track-2', dot: 'bg-track-2', wash: 'bg-track-2/[0.06]', ring: 'ring-track-2/40' },
  3: { rule: 'bg-track-3', dot: 'bg-track-3', wash: 'bg-track-3/[0.06]', ring: 'ring-track-3/40' },
  4: { rule: 'bg-track-4', dot: 'bg-track-4', wash: 'bg-track-4/[0.06]', ring: 'ring-track-4/40' },
  5: { rule: 'bg-track-5', dot: 'bg-track-5', wash: 'bg-track-5/[0.06]', ring: 'ring-track-5/40' },
};

export function trackStyle(track: string | null | undefined) {
  const i = KNOWN.indexOf(track ?? '');
  const pigment = (i >= 0 ? i + 1 : pigmentFor(track)) as Pigment;
  return STYLES[pigment];
}
