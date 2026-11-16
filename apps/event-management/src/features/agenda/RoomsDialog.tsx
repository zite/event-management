import { DoorOpen, PencilSimple, Plus, Trash, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'sonner';
import { fmtNumber, plural } from '@project/shared/format';
import { Button, Dialog, EmptyState, Field, Input, cn, easeOutExpo } from '@project/shared/ui';
import { useDeleteRoom, useSaveRoom, type Room } from './queries';
import { errorText } from '@project/shared/errors';

type Draft = { id?: string; name: string; floor: string; capacity: string; notes: string };

const toDraft = (r?: Room): Draft => ({ id: r?.id, name: r?.name ?? '', floor: r?.floor ?? '', capacity: r?.capacity ? String(r.capacity) : '', notes: r?.notes ?? '' });

function RoomForm({ draft, onCancel, onSaved }: { draft: Draft; onCancel: () => void; onSaved: () => void }) {
  const [d, setD] = useState(draft);
  const [tried, setTried] = useState(false);
  const save = useSaveRoom();
  const nameError = tried && !d.name.trim() ? 'Give the room a name.' : null;
  const submit = () => {
    setTried(true);
    if (!d.name.trim()) return;
    save.mutate(
      { id: d.id, name: d.name.trim(), floor: d.floor.trim(), capacity: Math.max(0, Math.round(Number(d.capacity) || 0)), notes: d.notes.trim() },
      {
        onSuccess: () => {
          toast.success(d.id ? `${d.name.trim()} saved` : `${d.name.trim()} added`);
          onSaved();
        },
        onError: e => toast.error(errorText(e)),
      },
    );
  };
  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.28, ease: easeOutExpo }}
      className="overflow-hidden"
      onSubmit={e => {
        e.preventDefault();
        submit();
      }}
    >
      <fieldset disabled={save.isPending} className="flex flex-col gap-3 bg-sunken/50 px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_160px_110px]">
          <Field label="Name" error={nameError}>
            {id => <Input id={id} value={d.name} onChange={e => setD({ ...d, name: e.target.value })} invalid={!!nameError} autoFocus placeholder="Main Stage" />}
          </Field>
          <Field label="Floor" optional>
            {id => <Input id={id} value={d.floor} onChange={e => setD({ ...d, floor: e.target.value })} placeholder="Level 2" />}
          </Field>
          <Field label="Seats">
            {id => <Input id={id} type="number" min={0} inputMode="numeric" value={d.capacity} onChange={e => setD({ ...d, capacity: e.target.value })} className="tabular" placeholder="0" />}
          </Field>
        </div>
        <Field label="Notes for the AV team" optional>
          {id => <Input id={id} value={d.notes} onChange={e => setD({ ...d, notes: e.target.value })} placeholder="Seating, screens, mics" />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="inverse" size="sm" loading={save.isPending}>
            {d.id ? 'Save room' : 'Add room'}
          </Button>
        </div>
      </fieldset>
    </motion.form>
  );
}

export function RoomsDialog({ open, onOpenChange, rooms }: { open: boolean; onOpenChange: (o: boolean) => void; rooms: Room[] }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const remove = useDeleteRoom();

  const tryDelete = (r: Room) => {
    setEditing(null);
    if (r.sessionCount > 0) {
      setConfirming(null);
      setBlocked(b => (b === r.id ? null : r.id));
      return;
    }
    setBlocked(null);
    setConfirming(r.id);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={o => {
        onOpenChange(o);
        if (!o) {
          setEditing(null);
          setBlocked(null);
          setConfirming(null);
        }
      }}
      size="lg"
      title="Rooms"
      description="Where sessions happen. Capacity shows in the schedule header."
      footer={
        <Button variant="secondary" icon={<Plus size={16} weight="bold" />} onClick={() => setEditing('new')} disabled={editing === 'new'}>
          Add room
        </Button>
      }
    >
      <div className="-mx-6 -my-4">
        {rooms.length === 0 && editing !== 'new' && (
          <EmptyState compact icon={DoorOpen} title="No rooms yet" description="Add the stages and rooms at your venue, then schedule sessions into them." />
        )}
        <ul className="divide-y divide-line border-b border-line">
          {rooms.map(r => (
            <li key={r.id}>
              {editing === r.id ? (
                <AnimatePresence initial={false}>
                  <RoomForm draft={toDraft(r)} onCancel={() => setEditing(null)} onSaved={() => setEditing(null)} />
                </AnimatePresence>
              ) : (
                <div className="flex min-h-[60px] items-center gap-4 px-6 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-ui font-semibold text-ink">{r.name}</div>
                    <div className="truncate text-meta text-ink-3">{[r.floor, r.notes].filter(Boolean).join(' · ') || 'No floor or notes yet'}</div>
                  </div>
                  <div className="tabular hidden w-24 shrink-0 text-right text-ui text-ink-2 sm:block">{r.capacity ? `${fmtNumber(r.capacity)} seats` : '–'}</div>
                  <div className="tabular shrink-0 text-right text-ui text-ink-2 sm:w-24">{plural(r.sessionCount, 'session')}</div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {confirming === r.id ? (
                      <span className="flex items-center gap-1 animate-pop-in">
                        <Button variant="ghost" size="sm" onClick={() => setConfirming(null)} disabled={remove.isPending}>
                          Keep
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={remove.isPending}
                          onClick={() =>
                            remove.mutate(r.id, {
                              onSuccess: () => {
                                toast.success(`${r.name} deleted`);
                                setConfirming(null);
                              },
                              onError: e => toast.error(errorText(e)),
                            })
                          }
                        >
                          Delete
                        </Button>
                      </span>
                    ) : (
                      <>
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.name}`} onClick={() => (setBlocked(null), setEditing(r.id))}>
                          <PencilSimple size={16} />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${r.name}`} onClick={() => tryDelete(r)} className="hover:text-danger">
                          <Trash size={16} />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}
              <AnimatePresence initial={false}>
                {blocked === r.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: easeOutExpo }}
                    className="overflow-hidden"
                    role="alert"
                  >
                    <p className={cn('mx-6 mb-3 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2.5 text-ui text-ink-2')}>
                      <WarningCircle size={18} className="mt-px shrink-0 text-warning" />
                      <span>
                        <strong className="font-semibold text-ink">{r.name}</strong> still has {plural(r.sessionCount, 'session')}. Move them to another room
                        before deleting it.
                      </span>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <AnimatePresence initial={false}>
          {editing === 'new' && <RoomForm key="new" draft={toDraft()} onCancel={() => setEditing(null)} onSaved={() => setEditing(null)} />}
        </AnimatePresence>
      </div>
    </Dialog>
  );
}
