import { Trash } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, ConfirmDialog, Dialog, Field, Input, Select, Textarea } from '@project/shared/ui';
import { useDeleteTask, useSaveTask, type Member, type Task } from './queries';

const CATEGORIES = ['Venue', 'Program', 'Marketing', 'Logistics', 'Sponsors', 'Registration'] as const;
const PRIORITIES = ['High', 'Medium', 'Low'] as const;
const STATUSES = ['To Do', 'In Progress', 'Done'] as const;

type Form = { task: string; notes: string; ownerId: string; dueDate: string; category: string; priority: string; status: Task['status'] };

const toForm = (t: Task): Form => ({
  task: t.task,
  notes: t.notes,
  ownerId: t.ownerId ?? '',
  dueDate: t.dueDate ?? '',
  category: t.category ?? '',
  priority: t.priority ?? '',
  status: t.status,
});

export function TaskDialog({ task, team, onClose }: { task: Task | null; team: Member[]; onClose: () => void }) {
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSaveTask();
  const remove = useDeleteTask();

  useEffect(() => {
    if (task) {
      setForm(toForm(task));
      setError(null);
    }
  }, [task]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => (f ? { ...f, [k]: v } : f));

  const submit = () => {
    if (!task || !form) return;
    if (!form.task.trim()) {
      setError('Give the task a title.');
      return;
    }
    save.mutate(
      {
        id: task.id,
        task: form.task.trim(),
        notes: form.notes,
        ownerId: form.ownerId || null,
        dueDate: form.dueDate || null,
        category: (form.category || null) as (typeof CATEGORIES)[number] | null,
        priority: (form.priority || null) as (typeof PRIORITIES)[number] | null,
        status: form.status,
      },
      { onSuccess: () => toast.success('Task saved') },
    );
    onClose();
  };

  const ownerMissing = !!form?.ownerId && !team.some(m => m.id === form.ownerId);

  return (
    <>
      <Dialog
        open={!!task && !confirmDelete}
        onOpenChange={o => !o && onClose()}
        title="Edit task"
        footer={
          <>
            <Button variant="danger-ghost" icon={<Trash size={18} />} className="mr-auto" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit}>
              Save
            </Button>
          </>
        }
      >
        {form && (
          <form
            className="flex flex-col gap-4"
            onSubmit={e => {
              e.preventDefault();
              submit();
            }}
          >
            <Field label="Task" error={error}>
              {id => <Input id={id} value={form.task} invalid={!!error} onChange={e => (set('task', e.target.value), setError(null))} maxLength={300} autoFocus />}
            </Field>
            <Field label="Notes" optional>
              {id => <Textarea id={id} rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Context, links, who to ask" />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Owner">
                {id => (
                  <Select id={id} value={form.ownerId} onChange={e => set('ownerId', e.target.value)}>
                    <option value="">No owner</option>
                    {ownerMissing && <option value={form.ownerId}>Former teammate</option>}
                    {team.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Due date" optional>
                {id => <Input id={id} type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />}
              </Field>
              <Field label="Category">
                {id => (
                  <Select id={id} value={form.category} onChange={e => set('category', e.target.value)}>
                    <option value="">No category</option>
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Priority">
                {id => (
                  <Select id={id} value={form.priority} onChange={e => set('priority', e.target.value)}>
                    <option value="">No priority</option>
                    {PRIORITIES.map(p => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Status" className="sm:col-span-2">
                {id => (
                  <Select id={id} value={form.status} onChange={e => set('status', e.target.value as Task['status'])}>
                    {STATUSES.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
            <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
          </form>
        )}
      </Dialog>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this task?"
        description={`“${task?.task ?? ''}” is removed for everyone on the team. This can’t be undone.`}
        confirmLabel="Delete task"
        pending={remove.isPending}
        onConfirm={() =>
          task &&
          remove.mutate(task.id, {
            onSuccess: () => {
              toast.success('Task deleted');
              setConfirmDelete(false);
              onClose();
            },
          })
        }
      />
    </>
  );
}
