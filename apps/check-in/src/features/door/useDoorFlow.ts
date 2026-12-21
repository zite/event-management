import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from 'zitejs/auth';
import { findAttendees } from '../../functions/findAttendees.functions';
import { lookupCode } from '../../functions/lookupCode.functions';
import { firstName } from '@project/shared/format';
import { doorOutcome, staffLabel, type DoorOutcome } from '@project/shared/server/checkin-door';
import { errorMessage, tracked } from '../../lib/network';
import { useCheckIn, useUndoCheckIn, type Attendee } from './queries';

export type Overlay =
  | { kind: 'success'; attendee: Attendee; autoDismiss: boolean }
  | { kind: 'already'; attendee: Attendee }
  | { kind: 'blocked'; attendee: Attendee }
  | { kind: 'notFound'; code: string }
  | { kind: 'error'; title: string; message: string; attendee: Attendee | null; retry: (() => void) | null };

/** Same code again within this window after a result closes is the same person still in front of the camera. */
const REPEAT_SCAN_MS = 5000;

const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Some browsers throw when vibration is blocked; the screen still answers.
  }
};

export function useDoorFlow() {
  const { user } = useAuth();
  const me = staffLabel(user);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [lookingUp, setLookingUp] = useState<string | null>(null);
  const last = useRef<{ code: string; at: number } | null>(null);
  const busy = useRef(false);
  const inFlight = useRef(new Map<string, Promise<unknown>>());
  // mutateAsync, not mutate: per-call callbacks of mutate only fire for the
  // latest call, and two quick scans must each get their own answer.
  const { mutateAsync: saveCheckIn } = useCheckIn();
  const { mutateAsync: saveUndo, isPending: undoPending } = useUndoCheckIn();

  /** Saves a check-in and remembers it, so an undo right after waits for it. */
  const save = useCallback(
    (attendee: Attendee) => {
      const admitted: Attendee = { ...attendee, checkedInAt: new Date().toISOString(), checkedInBy: me };
      const saving = saveCheckIn(admitted);
      const settled = saving.then(
        () => undefined,
        () => undefined,
      );
      inFlight.current.set(attendee.id, settled);
      void settled.then(() => {
        if (inFlight.current.get(attendee.id) === settled) inFlight.current.delete(attendee.id);
      });
      return { admitted, saving };
    },
    [saveCheckIn, me],
  );

  const admit = useCallback(
    (attendee: Attendee) => {
      const { admitted, saving } = save(attendee);
      setOverlay({ kind: 'success', attendee: admitted, autoDismiss: true });
      buzz([35, 40, 35]);
      saving.then(
        saved => {
          if (!saved.wasAlready) return;
          // Someone else checked them in between the scan and now: show their check-in, not ours.
          setOverlay(o => (o?.kind === 'success' && o.attendee.id === saved.id ? { kind: 'already', attendee: saved } : o));
        },
        error => {
          buzz([180, 80, 180]);
          setOverlay({
            kind: 'error',
            title: `${firstName(attendee.fullName)} isn’t checked in`,
            message: errorMessage(error),
            attendee,
            retry: () => admit(attendee),
          });
        },
      );
    },
    [save],
  );

  /** The inline button on a search row: no overlay, the row answers for itself. */
  const quickCheckIn = useCallback(
    async (attendee: Attendee) => {
      const { saving } = save(attendee);
      buzz(35);
      try {
        return await saving;
      } catch (error) {
        buzz([180, 80, 180]);
        toast.error(errorMessage(error));
        throw error;
      }
    },
    [save],
  );

  const show = useCallback(
    (attendee: Attendee | null, outcome: DoorOutcome, code: string) => {
      if (outcome === 'ok' && attendee) return admit(attendee);
      if (outcome === 'already' && attendee) {
        buzz([60, 80, 60]);
        return setOverlay({ kind: 'already', attendee });
      }
      buzz([180, 80, 180]);
      if ((outcome === 'waitlisted' || outcome === 'cancelled') && attendee) return setOverlay({ kind: 'blocked', attendee });
      setOverlay({ kind: 'notFound', code });
    },
    [admit],
  );

  const lookup = useCallback(
    async (raw: string, opts: { force?: boolean } = {}) => {
      const code = raw.trim();
      if (!code || busy.current) return;
      const prev = last.current;
      if (!opts.force && prev && prev.code === code && Date.now() - prev.at < REPEAT_SCAN_MS) return;
      last.current = { code, at: Date.now() };
      busy.current = true;
      setLookingUp(code);
      try {
        const result = await tracked(() => lookupCode({ data: { code } }));
        show(result.attendee, result.outcome, result.code);
      } catch (error) {
        buzz([180, 80, 180]);
        setOverlay({
          kind: 'error',
          title: 'Couldn’t look up that ticket',
          message: errorMessage(error),
          attendee: null,
          retry: () => {
            setOverlay(null);
            void lookup(code, { force: true });
          },
        });
      } finally {
        busy.current = false;
        setLookingUp(null);
      }
    },
    [show],
  );

  /** A tap on a search result answers exactly like a scan of their ticket. */
  const open = useCallback((a: Attendee) => show(a, doorOutcome(a), a.code), [show]);

  const dismiss = useCallback(() => {
    setOverlay(null);
    if (last.current) last.current = { ...last.current, at: Date.now() };
  }, []);

  /** Back to scanning, ready to read the same code again straight away. */
  const rescan = useCallback(() => {
    setOverlay(null);
    last.current = null;
  }, []);

  const undoCheckIn = useCallback(
    (a: Attendee) => {
      setOverlay(null);
      // An undo right after a scan must land after that scan's check-in, not race it.
      const pending = inFlight.current.get(a.id) ?? Promise.resolve();
      void pending.then(() => saveUndo(a)).then(
        () => toast.success(`${firstName(a.fullName)}’s check-in undone`),
        error => toast.error(errorMessage(error)),
      );
    },
    [saveUndo],
  );

  const showWalkIn = useCallback((a: Attendee) => {
    if (a.checkedInAt) {
      buzz([35, 40, 35]);
      setOverlay({ kind: 'success', attendee: a, autoDismiss: true });
    } else {
      toast.success(`${a.fullName} registered. Check them in when they’re ready.`);
    }
  }, []);

  /** Development only: renders an overlay with real data, without changing anything. */
  const demo = useCallback(
    async (kind: string, code: string | null) => {
      try {
        if (kind === 'error') {
          const { arriving } = await findAttendees({ data: { q: '' } });
          const a = arriving[0] ?? null;
          return setOverlay({
            kind: 'error',
            title: a ? `${firstName(a.fullName)} isn’t checked in` : 'Couldn’t look up that ticket',
            message: 'Can’t reach the server. Check the connection and try again.',
            attendee: a,
            retry: () => setOverlay(null),
          });
        }
        if (code) {
          const r = await lookupCode({ data: { code } });
          if (kind === 'success' && r.attendee) {
            return setOverlay({ kind: 'success', attendee: { ...r.attendee, checkedInAt: new Date().toISOString(), checkedInBy: me }, autoDismiss: false });
          }
          if (r.outcome === 'ok' || !r.attendee) return setOverlay({ kind: 'notFound', code: r.code });
          return setOverlay(r.outcome === 'already' ? { kind: 'already', attendee: r.attendee } : { kind: 'blocked', attendee: r.attendee });
        }
        const s = await findAttendees({ data: { q: '' } });
        if (kind === 'success' && s.arriving[0]) {
          return setOverlay({ kind: 'success', attendee: { ...s.arriving[0], checkedInAt: new Date().toISOString(), checkedInBy: me }, autoDismiss: false });
        }
        if (kind === 'already' && s.recent[0]) return setOverlay({ kind: 'already', attendee: s.recent[0] });
        setOverlay({ kind: 'notFound', code: 'FW-Q7X2KD' });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
    [me],
  );

  return { overlay, lookingUp, me, lookup, open, dismiss, rescan, admit, quickCheckIn, undoCheckIn, showWalkIn, demo, undoPending };
}

export type DoorFlow = ReturnType<typeof useDoorFlow>;
