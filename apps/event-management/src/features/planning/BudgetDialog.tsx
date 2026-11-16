import { Trash } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, ConfirmDialog, Dialog, Field, Input, Select, Textarea } from '@project/shared/ui';
import { useDeleteBudgetItem, useSaveBudgetItem, type BudgetLine } from './queries';
import { errorText } from '@project/shared/errors';

export const BUDGET_CATEGORIES = ['Venue', 'Catering', 'AV & Production', 'Marketing', 'Travel', 'Swag', 'Staffing', 'Other'] as const;
const STATUSES = ['Estimated', 'Committed', 'Paid'] as const;

type Form = {
  item: string;
  vendor: string;
  category: (typeof BUDGET_CATEGORIES)[number];
  status: (typeof STATUSES)[number];
  dueDate: string;
  planned: string;
  actual: string;
  notes: string;
};

const blank: Form = { item: '', vendor: '', category: 'Venue', status: 'Estimated', dueDate: '', planned: '', actual: '', notes: '' };

const toForm = (l: BudgetLine): Form => ({
  item: l.item,
  vendor: l.vendor,
  category: (BUDGET_CATEGORIES as readonly string[]).includes(l.category ?? '') ? (l.category as Form['category']) : 'Other',
  status: l.status,
  dueDate: l.dueDate ?? '',
  planned: l.planned ? String(l.planned) : '',
  actual: l.actual ? String(l.actual) : '',
  notes: l.notes,
});

function MoneyInput({ id, value, onChange, invalid, placeholder }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean; placeholder?: string }) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-body text-ink-3">$</span>
      <Input
        id={id}
        inputMode="decimal"
        type="number"
        min={0}
        step={1}
        value={value}
        invalid={invalid}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        className="tabular pl-7"
      />
    </span>
  );
}

/** Opens for an existing line, or for a new one when `line` is "new". */
export function BudgetDialog({ line, onClose }: { line: BudgetLine | 'new' | null; onClose: () => void }) {
  const [form, setForm] = useState<Form>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSaveBudgetItem();
  const remove = useDeleteBudgetItem();
  const existing = line && line !== 'new' ? line : null;

  useEffect(() => {
    if (!line) return;
    setForm(line === 'new' ? blank : toForm(line));
    setErrors({});
  }, [line]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: undefined }));
  };

  const submit = () => {
    const next: typeof errors = {};
    const planned = Number(form.planned || 0);
    const actual = Number(form.actual || 0);
    if (!form.item.trim()) next.item = 'Name the budget line.';
    if (form.planned === '' || !Number.isFinite(planned) || planned < 0) next.planned = 'Enter a planned amount of zero or more.';
    if (!Number.isFinite(actual) || actual < 0) next.actual = 'Enter zero or more.';
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate(
      {
        ...(existing ? { id: existing.id } : {}),
        item: form.item.trim(),
        vendor: form.vendor.trim(),
        category: form.category,
        status: form.status,
        dueDate: form.dueDate || null,
        planned,
        actual,
        notes: form.notes,
      },
      {
        onSuccess: () => {
          toast.success(existing ? 'Budget line saved' : 'Budget line added');
          onClose();
        },
        onError: e => toast.error(errorText(e)),
      },
    );
  };

  return (
    <>
      <Dialog
        open={!!line && !confirmDelete}
        onOpenChange={o => !o && !save.isPending && onClose()}
        title={existing ? 'Edit budget line' : 'Add a budget line'}
        description={existing ? undefined : 'Planned is what you expect to spend. Actual is what is committed or paid so far.'}
        footer={
          <>
            {existing && (
              <Button variant="danger-ghost" icon={<Trash size={18} />} className="mr-auto" onClick={() => setConfirmDelete(true)} disabled={save.isPending}>
                Delete
              </Button>
            )}
            <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button variant="primary" loading={save.isPending} onClick={submit}>
              {existing ? 'Save' : 'Add line'}
            </Button>
          </>
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset disabled={save.isPending} className="contents">
            <Field label="Item" error={errors.item}>
              {id => <Input id={id} value={form.item} invalid={!!errors.item} onChange={e => set('item', e.target.value)} placeholder="Stage, sound and lighting" maxLength={200} autoFocus />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Vendor" optional>
                {id => <Input id={id} value={form.vendor} onChange={e => set('vendor', e.target.value)} placeholder="Brightline AV" maxLength={200} />}
              </Field>
              <Field label="Category">
                {id => (
                  <Select id={id} value={form.category} onChange={e => set('category', e.target.value as Form['category'])}>
                    {BUDGET_CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Planned" error={errors.planned}>
                {id => <MoneyInput id={id} value={form.planned} invalid={!!errors.planned} onChange={v => set('planned', v)} placeholder="0" />}
              </Field>
              <Field label="Actual" error={errors.actual} hint="Spent or committed so far">
                {id => <MoneyInput id={id} value={form.actual} invalid={!!errors.actual} onChange={v => set('actual', v)} placeholder="0" />}
              </Field>
              <Field label="Status">
                {id => (
                  <Select id={id} value={form.status} onChange={e => set('status', e.target.value as Form['status'])}>
                    {STATUSES.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Due" optional>
                {id => <Input id={id} type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />}
              </Field>
            </div>
            <Field label="Notes" optional>
              {id => <Textarea id={id} rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Quote reference, what changed, who approved it" />}
            </Field>
          </fieldset>
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
      </Dialog>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this budget line?"
        description={`“${existing?.item ?? ''}” and its amounts come out of the budget totals. This can’t be undone.`}
        confirmLabel="Delete line"
        pending={remove.isPending}
        onConfirm={() =>
          existing &&
          remove.mutate(existing.id, {
            onSuccess: () => {
              toast.success('Budget line deleted');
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
