import { Trash, Warning } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { dayKey } from '@project/shared/event';
import { fmtDay, fmtTimeRange } from '@project/shared/format';
import { Button, ConfirmDialog, Field, Input, Select, Sheet, Switch, Textarea, cn, easeOutExpo } from '@project/shared/ui';
import { useDeleteSession, useSaveSession, type Agenda, type Session } from './queries';
import { SpeakerPicker } from './SpeakerPicker';
import { overlaps, toTimeInput, zonedToIso } from './time';
import { SESSION_TYPES, TRACKS, type SessionType, type Track } from './tracks';
import { errorText } from '@project/shared/errors';

export type SessionPrefill = { day: string; roomId: string | null; start: string };

type Form = {
  title: string;
  description: string;
  day: string;
  start: string;
  end: string;
  roomId: string;
  track: Track;
  type: SessionType;
  speakerIds: string[];
  published: boolean;
};

const addMinutes = (hhmm: string, minutes: number) => {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

function initialForm(session: Session | null, prefill: SessionPrefill, firstRoom: string | null): Form {
  if (session) {
    return {
      title: session.title,
      description: session.description,
      day: session.startsAt ? dayKey(session.startsAt) : prefill.day,
      start: toTimeInput(session.startsAt) || '09:00',
      end: toTimeInput(session.endsAt) || '09:45',
      roomId: session.roomId ?? '',
      track: ((TRACKS as readonly string[]).includes(session.track ?? '') ? session.track : 'General') as Track,
      type: ((SESSION_TYPES as readonly string[]).includes(session.type ?? '') ? session.type : 'Talk') as SessionType,
      speakerIds: session.speakers.map(s => s.id),
      published: session.status === 'Published',
    };
  }
  return {
    title: '',
    description: '',
    day: prefill.day,
    start: prefill.start,
    end: addMinutes(prefill.start, 40),
    roomId: prefill.roomId ?? firstRoom ?? '',
    track: 'Product',
    type: 'Talk',
    speakerIds: [],
    published: false,
  };
}

type Conflict = { key: string; text: ReactNode };

function useConflicts(form: Form, agenda: Agenda, selfId: string | null): Conflict[] {
  return useMemo(() => {
    const startIso = zonedToIso(form.day, form.start);
    const endIso = zonedToIso(form.day, form.end);
    if (!startIso || !endIso || endIso <= startIso) return [];
    const mine = { start: new Date(startIso).getTime(), end: new Date(endIso).getTime() };
    const others = agenda.sessions.filter(s => s.id !== selfId && s.startsAt && s.endsAt);
    const at = (s: Session) => ({ start: new Date(s.startsAt!).getTime(), end: new Date(s.endsAt!).getTime() });
    const out: Conflict[] = [];
    if (form.roomId) {
      const room = agenda.rooms.find(r => r.id === form.roomId);
      for (const s of others.filter(o => o.roomId === form.roomId && overlaps(mine, at(o)))) {
        out.push({
          key: `room-${s.id}`,
          text: (
            <>
              <strong className="font-semibold">{room?.name ?? 'This room'}</strong> already has “{s.title}” at {fmtTimeRange(s.startsAt, s.endsAt)}.
            </>
          ),
        });
      }
    }
    for (const id of form.speakerIds) {
      const speaker = agenda.speakers.find(sp => sp.id === id);
      if (!speaker) continue;
      if (speaker.status === 'Declined') {
        out.push({ key: `declined-${id}`, text: <><strong className="font-semibold">{speaker.fullName}</strong> declined to speak.</> });
      }
      for (const s of others.filter(o => o.speakers.some(sp => sp.id === id) && overlaps(mine, at(o)))) {
        out.push({
          key: `speaker-${id}-${s.id}`,
          text: (
            <>
              <strong className="font-semibold">{speaker.fullName}</strong> is already speaking at {fmtTimeRange(s.startsAt, s.endsAt)} in “{s.title}”
              {s.roomName ? ` (${s.roomName})` : ''}.
            </>
          ),
        });
      }
    }
    return out;
  }, [form.day, form.start, form.end, form.roomId, form.speakerIds, agenda, selfId]);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line px-6 py-6 first:border-t-0">
      <h3 className="text-micro uppercase text-ink-3">{title}</h3>
      {children}
    </section>
  );
}

export function SessionSheet({
  open,
  sessionId,
  prefill,
  agenda,
  onClose,
}: {
  open: boolean;
  sessionId: string | null;
  prefill: SessionPrefill;
  agenda: Agenda;
  onClose: () => void;
}) {
  const session = sessionId ? (agenda.sessions.find(s => s.id === sessionId) ?? null) : null;
  const [form, setForm] = useState<Form>(() => initialForm(session, prefill, agenda.rooms[0]?.id ?? null));
  const [touched, setTouched] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSaveSession();
  const remove = useDeleteSession();

  // Re-seed the form whenever a different session (or a fresh new one) opens.
  useEffect(() => {
    if (!open) return;
    setForm(initialForm(session, prefill, agenda.rooms[0]?.id ?? null));
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sessionId, prefill.day, prefill.start, prefill.roomId]);

  const conflicts = useConflicts(form, agenda, session?.id ?? null);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(f => ({ ...f, [key]: value }));
  const timeError = form.start && form.end && form.end <= form.start ? 'Ends before it starts.' : null;
  const titleError = touched && !form.title.trim() ? 'Give the session a title.' : null;
  const busy = save.isPending || remove.isPending;
  const missing = !!sessionId && !session && !remove.isSuccess;

  const submit = () => {
    setTouched(true);
    if (!form.title.trim() || timeError) return;
    const startsAt = zonedToIso(form.day, form.start);
    const endsAt = zonedToIso(form.day, form.end);
    if (!startsAt || !endsAt) return;
    save.mutate(
      {
        id: session?.id,
        title: form.title.trim(),
        description: form.description.trim(),
        startsAt,
        endsAt,
        roomId: form.roomId || null,
        track: form.track,
        type: form.type,
        speakerIds: form.speakerIds,
        status: form.published ? 'Published' : 'Draft',
      },
      {
        onSuccess: () => {
          toast.success(session ? 'Session saved' : form.published ? 'Session added to the agenda' : 'Draft session added');
          onClose();
        },
        onError: e => toast.error(errorText(e)),
      },
    );
  };

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={o => !o && !busy && onClose()}
        eyebrow={session ? `${fmtDay(session.startsAt)} · ${fmtTimeRange(session.startsAt, session.endsAt)}` : fmtDay(zonedToIso(form.day, '12:00'))}
        title={session?.title ?? (form.title.trim() || 'New session')}
        footer={
          missing ? undefined : (
            <>
              {session && (
                <Button variant="danger-ghost" icon={<Trash size={16} />} onClick={() => setConfirmDelete(true)} disabled={busy} className="mr-auto">
                  Delete
                </Button>
              )}
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button variant="primary" loading={save.isPending} disabled={remove.isPending} onClick={submit}>
                {session ? 'Save session' : 'Add session'}
              </Button>
            </>
          )
        }
      >
        {missing ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-title text-ink">This session isn’t on the agenda anymore</p>
            <p className="mt-1 text-ui text-ink-2">It may have been deleted by someone else.</p>
          </div>
        ) : (
          <form
            className="flex min-h-full flex-col"
            onSubmit={e => {
              e.preventDefault();
              submit();
            }}
          >
            <fieldset disabled={busy} className="contents">
              <Section title="Details">
                <Field label="Title" error={titleError}>
                  {id => <Input id={id} value={form.title} onChange={e => set('title', e.target.value)} invalid={!!titleError} placeholder="What’s the session called?" autoFocus={!session} />}
                </Field>
                <Field label="Description" optional>
                  {id => <Textarea id={id} value={form.description} onChange={e => set('description', e.target.value)} rows={4} placeholder="Two or three sentences for the public agenda." />}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Track">
                    {id => (
                      <Select id={id} value={form.track} onChange={e => set('track', e.target.value as Track)}>
                        {TRACKS.map(t => (
                          <option key={t}>{t}</option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Type">
                    {id => (
                      <Select id={id} value={form.type} onChange={e => set('type', e.target.value as SessionType)}>
                        {SESSION_TYPES.map(t => (
                          <option key={t}>{t}</option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
              </Section>

              <Section title="When and where">
                <Field label="Day">
                  {id => (
                    <Select id={id} value={form.day} onChange={e => set('day', e.target.value)}>
                      {agenda.days.map(d => (
                        <option key={d} value={d}>
                          {fmtDay(zonedToIso(d, '12:00'))}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Starts" hint="Venue time (PT)">
                    {id => <Input id={id} type="time" step={300} value={form.start} onChange={e => set('start', e.target.value)} className="tabular" />}
                  </Field>
                  <Field label="Ends" error={timeError}>
                    {id => <Input id={id} type="time" step={300} value={form.end} onChange={e => set('end', e.target.value)} invalid={!!timeError} className="tabular" />}
                  </Field>
                </div>
                <Field label="Room">
                  {id => (
                    <Select id={id} value={form.roomId} onChange={e => set('roomId', e.target.value)}>
                      {agenda.rooms.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                          {r.capacity ? ` · ${r.capacity} seats` : ''}
                        </option>
                      ))}
                      <option value="">No room (break, meal, social)</option>
                    </Select>
                  )}
                </Field>
              </Section>

              <Section title="Speakers">
                <SpeakerPicker speakers={agenda.speakers} value={form.speakerIds} onChange={ids => set('speakerIds', ids)} disabled={busy} />
              </Section>

              <Section title="Visibility">
                <label className="flex cursor-pointer items-start justify-between gap-4">
                  <span>
                    <span className="block text-ui font-semibold text-ink">Published</span>
                    <span className="block text-meta text-ink-3">
                      {form.published ? 'Shows on the public agenda.' : 'A draft only the team can see.'}
                    </span>
                  </span>
                  <Switch checked={form.published} onCheckedChange={v => set('published', v)} label="Published" disabled={busy} />
                </label>
              </Section>
            </fieldset>

            <AnimatePresence initial={false}>
              {conflicts.length > 0 && (
                <motion.div
                  key="conflicts"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.25, ease: easeOutExpo }}
                  className="sticky bottom-0 z-10 mt-auto border-t border-warning/25 bg-card px-6 py-4"
                  role="status"
                  aria-live="polite"
                >
                  <div className="rounded-md bg-warning/10 px-4 py-3">
                    <p className="flex items-center gap-2 text-ui font-semibold text-warning">
                      <Warning size={16} weight="bold" />
                      {conflicts.length === 1 ? 'One clash to check' : `${conflicts.length} clashes to check`}
                    </p>
                    <ul className="mt-1.5 flex flex-col gap-1 pl-6 text-ui text-ink-2">
                      {conflicts.map(c => (
                        <li key={c.key} className={cn('list-disc marker:text-warning')}>
                          {c.text}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 pl-6 text-meta text-ink-3">You can still save; the schedule will flag it.</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this session?"
        description={
          <>
            “{session?.title}” comes off the agenda for good
            {session?.speakers.length ? `, and ${session.speakers.map(s => s.fullName.split(' ')[0]).join(' and ')} will no longer be listed on it` : ''}.
          </>
        }
        confirmLabel="Delete session"
        pending={remove.isPending}
        onConfirm={() =>
          session &&
          remove.mutate(session.id, {
            onSuccess: () => {
              toast.success('Session deleted');
              setConfirmDelete(false);
              onClose();
            },
            onError: e => toast.error(errorText(e)),
          })
        }
      />
    </>
  );
}
