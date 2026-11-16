import { DotsThree, PencilSimple, Plus, Tag, Trash } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fmtNumber, pct } from '@project/shared/format';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Menu,
  Skeleton,
  Switch,
  Textarea,
  Tooltip,
  cn,
  easeOutExpo,
  table,
} from '@project/shared/ui';
import { apiError, errorText } from '@project/shared/errors';
import { useDeletePromo, usePromoCodes, useSavePromo, useTogglePromo, type Promo, type Ticket } from './queries';

/* ---------- Editor ---------- */

type Draft = { code: string; discount: string; maxUses: string; ticketIds: string[]; active: boolean; notes: string };
type Errors = Partial<Record<'code' | 'discount' | 'maxUses', string>>;

const toDraft = (p: Promo | null): Draft => ({
  code: p?.code ?? '',
  discount: p ? String(p.discountPercent) : '',
  maxUses: p?.maxUses ? String(p.maxUses) : '',
  ticketIds: p?.tickets.map(t => t.id) ?? [],
  active: p?.active ?? true,
  notes: p?.notes ?? '',
});

function PromoDialog({ open, promo, tickets, onOpenChange }: { open: boolean; promo: Promo | null; tickets: Ticket[]; onOpenChange: (o: boolean) => void }) {
  const save = useSavePromo();
  const [draft, setDraft] = useState<Draft>(() => toDraft(promo));
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (open) {
      setDraft(toDraft(promo));
      setErrors({});
    }
  }, [open, promo]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft(d => ({ ...d, [key]: value }));
    if (key in errors) setErrors(e => ({ ...e, [key]: undefined }));
  };
  const busy = save.isPending;
  const discount = Number(draft.discount || 0);
  const linkedHidden = tickets.filter(t => draft.ticketIds.includes(t.id) && t.visibility === 'Hidden');

  const submit = () => {
    const e: Errors = {};
    if (draft.code.length < 3) e.code = 'Use at least 3 characters.';
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) e.discount = 'Enter a percent from 0 to 100.';
    const max = draft.maxUses ? Number(draft.maxUses) : null;
    if (max !== null && (!Number.isInteger(max) || max < 1)) e.maxUses = 'Enter a whole number, or leave it blank.';
    setErrors(e);
    if (Object.keys(e).length) return;
    save.mutate(
      { id: promo?.id, code: draft.code, discountPercent: discount, maxUses: max, ticketIds: draft.ticketIds, active: draft.active, notes: draft.notes },
      {
        onSuccess: r => {
          toast.success(promo ? `${r.code} saved` : `${r.code} created`);
          onOpenChange(false);
        },
        onError: err => {
          const x = apiError(err);
          if (x.code === 'CONFLICT' || x.code === 'BAD_REQUEST') setErrors(prev => ({ ...prev, code: x.message }));
          else toast.error(x.message);
        },
      },
    );
  };

  const toggleTicket = (id: string, on: boolean) =>
    set('ticketIds', on ? [...draft.ticketIds, id] : draft.ticketIds.filter(x => x !== id));

  return (
    <Dialog
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      title={promo ? `Edit ${promo.code}` : 'New promo code'}
      description="A discount, a way into a hidden ticket, or both."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={submit}>
            {promo ? 'Save code' : 'Create code'}
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={busy} className="flex flex-col gap-5">
          <Field label="Code" error={errors.code} hint="Letters and numbers. People type it in, so keep it short.">
            {id => (
              <Input
                id={id}
                value={draft.code}
                onChange={e => set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                invalid={!!errors.code}
                placeholder="FRIENDS15"
                maxLength={32}
                autoFocus
                autoComplete="off"
                spellCheck={false}
                className="font-mono tracking-wider"
              />
            )}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Discount"
              error={errors.discount}
              hint={
                discount > 0
                  ? undefined
                  : linkedHidden.length
                    ? 'No discount: it only unlocks the hidden ticket.'
                    : 'Blank or 0 gives no discount. Link a hidden ticket for an unlock code.'
              }
            >
              {id => (
                <span className="relative block">
                  <Input
                    id={id}
                    inputMode="numeric"
                    value={draft.discount}
                    onChange={e => set('discount', e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                    invalid={!!errors.discount}
                    placeholder="0"
                    className="tabular pr-8"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body text-ink-3">%</span>
                </span>
              )}
            </Field>
            <Field label="Max uses" optional error={errors.maxUses} hint="Blank means no limit. Cancelled registrations give their use back.">
              {id => (
                <Input
                  id={id}
                  inputMode="numeric"
                  value={draft.maxUses}
                  onChange={e => set('maxUses', e.target.value.replace(/[^0-9]/g, ''))}
                  invalid={!!errors.maxUses}
                  placeholder="No limit"
                  className="tabular"
                />
              )}
            </Field>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-meta font-semibold text-ink-2" id="promo-tickets">
              Applies to
            </span>
            <div role="group" aria-labelledby="promo-tickets" className="divide-y divide-line rounded-lg border border-line">
              {tickets.map(t => (
                <div key={t.id} className="flex min-h-11 items-center justify-between gap-3 px-3.5 py-2">
                  <Checkbox checked={draft.ticketIds.includes(t.id)} onCheckedChange={v => toggleTicket(t.id, v)} label={t.name} />
                  {t.visibility === 'Hidden' && <Badge>Hidden</Badge>}
                </div>
              ))}
            </div>
            <p className="text-meta text-ink-3">
              {draft.ticketIds.length === 0
                ? 'None checked means any ticket.'
                : linkedHidden.length
                  ? `Unlocks ${linkedHidden.map(t => t.name).join(' and ')} on the Event Site.`
                  : 'Only works for the checked tickets.'}
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-sunken/50 px-4 py-3">
            <span>
              <span className="block text-ui font-semibold text-ink">Active</span>
              <span className="block text-meta text-ink-3">Turn it off to stop new uses. People who used it keep their price.</span>
            </span>
            <Switch checked={draft.active} onCheckedChange={v => set('active', v)} label="Active" />
          </label>

          <Field label="Notes" optional hint="Who it’s for. Only the team sees this.">
            {id => <Textarea id={id} rows={2} value={draft.notes} onChange={e => set('notes', e.target.value)} />}
          </Field>
        </fieldset>
      </form>
    </Dialog>
  );
}

/* ---------- Table ---------- */

function DiscountCell({ p }: { p: Promo }) {
  if (p.discountPercent > 0) return <span className="tabular font-semibold text-ink">{p.discountPercent}% off</span>;
  if (p.tickets.some(t => t.visibility === 'Hidden')) return <Badge tone="info">Unlocks ticket</Badge>;
  return <span className="text-ink-3">No discount</span>;
}

function UsesCell({ p }: { p: Promo }) {
  if (!p.maxUses) return <span className="tabular text-ink-2">{fmtNumber(p.uses)} · no limit</span>;
  const ratio = Math.min(100, pct(p.uses, p.maxUses));
  const full = p.uses >= p.maxUses;
  return (
    <div className="flex items-center gap-2.5">
      <span className="tabular w-[52px] shrink-0 text-ink">
        {fmtNumber(p.uses)} <span className="text-ink-3">/ {fmtNumber(p.maxUses)}</span>
      </span>
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line" aria-hidden>
        <motion.span
          className={cn('block h-full rounded-full', full ? 'bg-danger' : 'bg-ink')}
          initial={{ width: 0 }}
          animate={{ width: `${ratio}%` }}
          transition={{ duration: 0.7, ease: easeOutExpo }}
        />
      </span>
    </div>
  );
}

function PromoSkeleton() {
  return (
    <div className="divide-y divide-line border-t border-line">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex h-14 items-center gap-6 px-5 sm:px-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="ml-auto h-5 w-9 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function PromoCodes({ tickets, newSignal }: { tickets: Ticket[]; newSignal?: number }) {
  const q = usePromoCodes();
  const toggle = useTogglePromo();
  const remove = useDeletePromo();
  const [editing, setEditing] = useState<Promo | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Promo | null>(null);

  useEffect(() => {
    if (newSignal) setCreating(true);
  }, [newSignal]);

  const promos = q.data ?? [];
  const onToggle = (p: Promo, active: boolean, done?: () => void) =>
    toggle.mutate(
      { ...p, active },
      {
        onSuccess: () => toast.success(active ? `${p.code} is on` : `${p.code} turned off`),
        onError: err => toast.error(errorText(err)),
        onSettled: done,
      },
    );

  return (
    <Card>
      <CardHeader
        title="Promo codes"
        description="Discounts, and the way into hidden tickets"
        action={
          <Button size="sm" icon={<Plus size={16} weight="bold" />} onClick={() => setCreating(true)}>
            New code
          </Button>
        }
        className="pb-4"
      />
      {q.isPending ? (
        <PromoSkeleton />
      ) : q.isError ? (
        <ErrorState error={errorText(q.error)} onRetry={() => q.refetch()} />
      ) : promos.length === 0 ? (
        <div className="border-t border-line">
          <EmptyState
            compact
            className="px-5"
            icon={Tag}
            title="No promo codes yet"
            description="Give a discount, or unlock a hidden ticket like a student rate."
            action={
              <Button size="sm" icon={<Plus size={16} weight="bold" />} onClick={() => setCreating(true)}>
                New code
              </Button>
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={cn(table.table, 'min-w-[820px] table-fixed')}>
            <thead>
              <tr>
                <th className={cn(table.th, 'w-[28%] border-t')}>Code</th>
                <th className={cn(table.th, 'w-[15%] border-t')}>Discount</th>
                <th className={cn(table.th, 'w-[17%] border-t')}>Uses</th>
                <th className={cn(table.th, 'border-t')}>Applies to</th>
                <th className={cn(table.th, 'w-[84px] border-t')}>Active</th>
                <th className={cn(table.th, 'w-[64px] border-t')}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {promos.map(p => (
                  <motion.tr
                    key={p.id}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, ease: easeOutExpo }}
                    className={cn(table.tr, 'h-14')}
                  >
                    <td className={table.td}>
                      <div className="min-w-0">
                        <div className={cn('font-mono text-ui font-semibold tracking-wider', p.active ? 'text-ink' : 'text-ink-3')}>
                          {p.code}
                        </div>
                        {p.notes && <div className="truncate text-meta text-ink-3">{p.notes}</div>}
                      </div>
                    </td>
                    <td className={table.td}>
                      <DiscountCell p={p} />
                    </td>
                    <td className={table.td}>
                      <UsesCell p={p} />
                    </td>
                    <td className={cn(table.td, 'truncate')}>
                      {p.tickets.length ? (
                        <Tooltip content={p.tickets.length > 1 ? p.tickets.map(t => t.name).join(', ') : null}>
                          <span className="truncate text-ink-2">{p.tickets.map(t => t.name).join(', ')}</span>
                        </Tooltip>
                      ) : (
                        <span className="text-ink-3">Any ticket</span>
                      )}
                    </td>
                    <td className={table.td}>
                      <Switch checked={p.active} onCheckedChange={v => onToggle(p, v)} label={`${p.code} active`} />
                    </td>
                    <td className={cn(table.td, 'text-right')}>
                      <Menu
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.code}`}>
                            <DotsThree size={18} weight="bold" />
                          </Button>
                        }
                        items={[
                          { label: 'Edit', icon: <PencilSimple size={16} />, onSelect: () => setEditing(p) },
                          { type: 'separator' },
                          p.everUsed > 0 && !p.active
                            ? { label: 'Delete', icon: <Trash size={16} />, disabled: true, hint: 'Used', onSelect: () => undefined }
                            : { label: 'Delete', icon: <Trash size={16} />, tone: 'danger', onSelect: () => setDeleting(p) },
                        ]}
                      />
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <PromoDialog
        open={creating || !!editing}
        promo={editing}
        tickets={tickets}
        onOpenChange={o => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />

      {deleting && deleting.everUsed > 0 ? (
        <ConfirmDialog
          open
          tone="primary"
          onOpenChange={o => !o && setDeleting(null)}
          title={`Turn off ${deleting.code} instead?`}
          description={`${deleting.code} has been used, so deleting it would lose which registrations used it. Turning it off stops new uses and keeps the history.`}
          confirmLabel="Turn it off"
          pending={toggle.isPending}
          onConfirm={() => onToggle(deleting, false, () => setDeleting(null))}
        />
      ) : (
        <ConfirmDialog
          open={!!deleting}
          onOpenChange={o => !o && setDeleting(null)}
          title={`Delete ${deleting?.code ?? 'this code'}?`}
          description="Nobody has used it yet, so nothing else changes. This can’t be undone."
          confirmLabel="Delete code"
          pending={remove.isPending}
          onConfirm={() =>
            deleting &&
            remove.mutate(deleting.id, {
              onSuccess: () => {
                toast.success(`${deleting.code} deleted`);
                setDeleting(null);
              },
              onError: err => {
                toast.error(errorText(err));
                setDeleting(null);
              },
            })
          }
        />
      )}
    </Card>
  );
}
