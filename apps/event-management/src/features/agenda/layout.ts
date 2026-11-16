import { dayKey } from '@project/shared/event';
import type { Session } from './queries';
import { minuteOfDay, overlaps } from './time';

export type Placed = {
  session: Session;
  start: number;
  end: number;
  lane: number;
  lanes: number;
  /** Other sessions in the same room at an overlapping time. */
  clashes: Session[];
};

export type DayLayout = {
  startMin: number;
  endMin: number;
  byRoom: Map<string, Placed[]>;
  bands: Placed[];
};

const span = (s: Session) => {
  const start = minuteOfDay(s.startsAt!);
  const endRaw = minuteOfDay(s.endsAt!);
  // A session that runs past midnight is drawn to the end of the day.
  const end = dayKey(s.endsAt!) !== dayKey(s.startsAt!) || endRaw <= start ? 24 * 60 : endRaw;
  return { start, end };
};

export function sessionsOnDay(sessions: Session[], day: string): Session[] {
  return sessions.filter(s => s.startsAt && s.endsAt && dayKey(s.startsAt) === day);
}

/** Side-by-side lanes for sessions that overlap in one room. */
function assignLanes(items: Placed[]) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const close = () => {
    for (const p of cluster) p.lanes = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };
  for (const p of sorted) {
    if (p.start >= clusterEnd && cluster.length) close();
    let lane = laneEnds.findIndex(end => end <= p.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(p.end);
    } else laneEnds[lane] = p.end;
    p.lane = lane;
    cluster.push(p);
    clusterEnd = Math.max(clusterEnd, p.end);
  }
  if (cluster.length) close();
}

/** `frame` keeps the day's time range steady while filters hide some sessions. */
export function layoutDay(sessions: Session[], roomIds: string[], frame: Session[] = sessions): DayLayout {
  const placed = sessions.map(s => ({ session: s, ...span(s), lane: 0, lanes: 1, clashes: [] as Session[] }));
  const known = new Set(roomIds);
  const byRoom = new Map<string, Placed[]>(roomIds.map(id => [id, []]));
  const bands: Placed[] = [];
  for (const p of placed) {
    if (p.session.roomId && known.has(p.session.roomId)) byRoom.get(p.session.roomId)!.push(p);
    else bands.push(p);
  }
  for (const list of byRoom.values()) {
    for (const p of list) p.clashes = list.filter(o => o !== p && overlaps(p, o)).map(o => o.session);
    assignLanes(list);
  }
  const framed = frame.map(span);
  const starts = framed.map(p => p.start);
  const ends = framed.map(p => p.end);
  const startMin = starts.length ? Math.floor(Math.min(...starts) / 60) * 60 : 9 * 60;
  const endMin = ends.length ? Math.min(24 * 60, Math.ceil(Math.max(...ends) / 60) * 60) : 17 * 60;
  return { startMin, endMin: Math.min(24 * 60, Math.max(endMin, startMin + 4 * 60)), byRoom, bands };
}

/** The first half-hour where a 40-minute session fits, room by room, for "New session". */
export function firstFreeSlot(sessions: Session[], roomIds: string[], day: string): { roomId: string | null; start: string } {
  const placed = sessionsOnDay(sessions, day).map(s => ({ roomId: s.roomId, ...span(s) }));
  for (const roomId of roomIds) {
    const taken = placed.filter(p => p.roomId === roomId);
    for (let m = 9 * 60; m <= 17 * 60; m += 30) {
      if (!taken.some(p => overlaps(p, { start: m, end: m + 40 }))) {
        return { roomId, start: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
      }
    }
  }
  return { roomId: roomIds[0] ?? null, start: '09:00' };
}
