export const TRACKS = ['Product', 'Engineering', 'Design', 'Leadership', 'General'] as const;
export const SESSION_TYPES = ['Keynote', 'Talk', 'Workshop', 'Panel', 'Break', 'Networking'] as const;

export type Track = (typeof TRACKS)[number];
export type SessionType = (typeof SESSION_TYPES)[number];

/** Track pigments: a 3px rule, a 6% wash and a dot. Never a fill behind text. */
export const trackStyle: Record<Track, { rule: string; wash: string; dot: string }> = {
  Product: { rule: 'before:bg-track-1', wash: 'bg-track-1/[0.06]', dot: 'bg-track-1' },
  Engineering: { rule: 'before:bg-track-2', wash: 'bg-track-2/[0.06]', dot: 'bg-track-2' },
  Design: { rule: 'before:bg-track-3', wash: 'bg-track-3/[0.06]', dot: 'bg-track-3' },
  Leadership: { rule: 'before:bg-track-4', wash: 'bg-track-4/[0.06]', dot: 'bg-track-4' },
  General: { rule: 'before:bg-track-5', wash: 'bg-track-5/[0.06]', dot: 'bg-track-5' },
};

export function styleForTrack(track: string | null | undefined) {
  return trackStyle[(TRACKS as readonly string[]).includes(track ?? '') ? (track as Track) : 'General'];
}
