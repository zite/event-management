import { ArrowSquareOut, ArrowUUpLeft, DotsThree, EnvelopeSimple, Trash, UploadSimple, UserPlus } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { EVENT } from '@project/shared/event';
import { EMAIL_RE, firstName, fmtDate, fmtRelative, plural } from '@project/shared/format';
import { Avatar, Button, ConfirmDialog, Field, Input, Menu, Select, Sheet, Spinner, StatusBadge, Textarea, Wordmark, cn, easeOutExpo } from '@project/shared/ui';
import { Link, navigate } from '../../lib/router';
import { TIERS, useAddSponsorStaff, useDeleteSponsor, useInviteSponsor, useSaveSponsor, type Sponsor, type SponsorPackage, type SponsorStatus } from './queries';
import { errorText } from '@project/shared/errors';

type Source = Sponsor['source'];
type Form = {
  companyName: string;
  tier: (typeof TIERS)[number];
  amount: string;
  status: SponsorStatus;
  source: Source;
  contactName: string;
  contactEmail: string;
  website: string;
  boothNumber: string;
  staffPasses: string;
  description: string;
  notes: string;
  logo: string | null;
};

const toForm = (s: Sponsor | null, packages: SponsorPackage[]): Form => {
  const tier = ((TIERS as readonly string[]).includes(s?.tier ?? '') ? s!.tier : 'Silver') as Form['tier'];
  const pkg = packages.find(p => p.tier === tier);
  return {
    companyName: s?.companyName ?? '',
    tier,
    amount: String(s ? s.amount : (pkg?.price ?? 0)),
    status: s?.status ?? 'Prospect',
    source: s?.source ?? 'Outreach',
    contactName: s?.contactName ?? '',
    contactEmail: s?.contactEmail ?? '',
    website: s?.website ?? '',
    boothNumber: s?.boothNumber ?? '',
    staffPasses: String(s ? s.staffPasses : (pkg?.passes ?? 0)),
    description: s?.description ?? '',
    notes: s?.notes ?? '',
    logo: s?.logo ?? null,
  };
};

function Section({ title, description, action, children }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line px-6 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-micro uppercase text-ink-3">{title}</h3>
          {description && <p className="mt-1 text-meta text-ink-3">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function StaffForm({ sponsor, onDone }: { sponsor: Sponsor; onDone: () => void }) {
  const [d, setD] = useState({ fullName: '', email: '', jobTitle: '' });
  const [tried, setTried] = useState(false);
  const add = useAddSponsorStaff();
  const nameError = tried && d.fullName.trim().length < 2 ? 'Add their full name.' : null;
  const emailError = tried && !EMAIL_RE.test(d.email.trim()) ? 'Add a valid email.' : null;
  const submit = () => {
    setTried(true);
    if (d.fullName.trim().length < 2 || !EMAIL_RE.test(d.email.trim())) return;
    add.mutate(
      { sponsorId: sponsor.id, fullName: d.fullName.trim(), email: d.email.trim(), jobTitle: d.jobTitle.trim() },
      {
        onSuccess: r => {
          toast.success(`${firstName(r.fullName)} added to ${sponsor.companyName}`, {
            description: r.emailed ? `Ticket ${r.code} emailed to them.` : `Ticket ${r.code} registered. No email sent (demo address).`,
          });
          onDone();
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
        e.stopPropagation();
        submit();
      }}
    >
      <fieldset disabled={add.isPending} className="flex flex-col gap-3 rounded-lg bg-sunken/60 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" error={nameError}>
            {id => <Input id={id} value={d.fullName} onChange={e => setD({ ...d, fullName: e.target.value })} invalid={!!nameError} autoFocus />}
          </Field>
          <Field label="Email" error={emailError}>
            {id => <Input id={id} type="email" value={d.email} onChange={e => setD({ ...d, email: e.target.value })} invalid={!!emailError} />}
          </Field>
        </div>
        <Field label="Job title" optional>
          {id => <Input id={id} value={d.jobTitle} onChange={e => setD({ ...d, jobTitle: e.target.value })} />}
        </Field>
        <div className="flex items-center justify-between gap-3">
          <p className="text-meta text-ink-3">They get a free {sponsor.companyName} staff pass and their ticket by email.</p>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" variant="inverse" size="sm" loading={add.isPending}>
              Register
            </Button>
          </div>
        </div>
      </fieldset>
    </motion.form>
  );
}

export function SponsorSheet({
  open,
  id,
  sponsor,
  packages,
  hasCompTicket,
  onClose,
}: {
  open: boolean;
  id: string | null;
  sponsor: Sponsor | null;
  packages: SponsorPackage[];
  hasCompTicket: boolean;
  onClose: () => void;
}) {
  const isNew = id === 'new';
  const sponsorId = isNew ? null : id;
  const createdRef = useRef<string | null>(null);
  const [form, setForm] = useState<Form>(() => toForm(sponsor, packages));
  const [initial, setInitial] = useState<Form>(() => toForm(sponsor, packages));
  const [tried, setTried] = useState(false);
  const [addingStaff, setAddingStaff] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploading, setUploading] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);
  const { upload } = useUpload();
  const save = useSaveSponsor();
  const invite = useInviteSponsor();
  const remove = useDeleteSponsor();
  const notFound = open && !isNew && !sponsor && !!id && createdRef.current !== id;

  useEffect(() => {
    if (!open || (id && id === createdRef.current)) return;
    createdRef.current = null;
    const next = toForm(sponsor, packages);
    setForm(next);
    setInitial(next);
    setTried(false);
    setAddingStaff(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(f => ({ ...f, [key]: value }));
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  const busy = save.isPending || invite.isPending || remove.isPending;
  const nameError = tried && !form.companyName.trim() ? 'Add the company name.' : null;
  const emailError = form.contactEmail.trim() && !EMAIL_RE.test(form.contactEmail.trim()) ? 'That email doesn’t look right.' : null;
  const contactFirst = firstName(form.contactName) || 'the contact';
  const inquiry = sponsor?.source === 'Website inquiry' && !!sponsor.inquiryMessage.trim();
  const pkg = packages.find(p => p.tier === form.tier);

  const persist = async (): Promise<string | null> => {
    setTried(true);
    if (!form.companyName.trim() || emailError) return null;
    try {
      const r = await save.mutateAsync({
        id: sponsorId ?? undefined,
        companyName: form.companyName.trim(),
        tier: form.tier,
        amount: Math.max(0, Number(form.amount) || 0),
        status: form.status,
        source: form.source,
        contactName: form.contactName.trim(),
        contactEmail: form.contactEmail.trim(),
        website: form.website.trim(),
        boothNumber: form.boothNumber.trim(),
        staffPasses: Math.max(0, Math.round(Number(form.staffPasses) || 0)),
        description: form.description.trim(),
        notes: form.notes.trim(),
        logoUrl: form.logo !== initial.logo ? form.logo : undefined,
      });
      if (r.warning) toast.warning(r.warning, { description: `${form.companyName.trim()} saved anyway.` });
      else toast.success(sponsorId ? `${form.companyName.trim()} saved` : `${form.companyName.trim()} added`);
      setInitial(form);
      if (!sponsorId) {
        createdRef.current = r.id;
        navigate(`/sponsors/${r.id}`, { replace: true });
      }
      return r.id;
    } catch (e) {
      toast.error(errorText(e, 'The sponsor didn’t save.'));
      return null;
    }
  };

  const sendInvite = async () => {
    const target = dirty || !sponsorId ? await persist() : sponsorId;
    if (!target) return;
    invite.mutate(target, {
      onSuccess: r => {
        if (r.sent) toast.success(`Portal invite sent to ${contactFirst}`);
        else if (r.reason?.startsWith('Demo address')) toast.success('Recorded, not delivered (demo address)', { description: `Logged in Messages as a sponsor invite to ${form.companyName.trim()}.` });
        else toast.error(`The invite was logged, but the email didn’t go out: ${r.reason ?? 'unknown reason'}`);
      },
      onError: e => toast.error(errorText(e)),
    });
  };

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await upload(file, file.name);
      set('logo', url);
    } catch {
      toast.error('That logo didn’t upload. Try an SVG or PNG under 10 MB.');
    } finally {
      setUploading(false);
    }
  };

  const staff = sponsor?.staff ?? [];
  const activeStaff = sponsor?.passesUsed ?? 0;
  const allowance = sponsor?.staffPasses ?? 0;
  const full = activeStaff >= allowance;
  const replyHref = sponsor?.contactEmail
    ? `mailto:${sponsor.contactEmail}?subject=${encodeURIComponent(`Re: Sponsoring ${EVENT.name}`)}&body=${encodeURIComponent(`Hi ${firstName(sponsor.contactName)},\n\n`)}`
    : null;
  const invitedAt = invite.data?.invitedAt ?? sponsor?.invitedAt ?? null;

  return (
    <>
      <Sheet
        open={open}
        width="lg"
        onOpenChange={o => !o && !busy && onClose()}
        eyebrow={isNew ? 'New sponsor' : `${form.tier} sponsor · ${form.status}`}
        title={form.companyName.trim() || 'New sponsor'}
        actions={
          sponsor ? (
            <Menu
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                  <DotsThree size={20} weight="bold" />
                </Button>
              }
              items={[
                ...(sponsor.website ? [{ label: 'Visit website', icon: <ArrowSquareOut size={16} />, onSelect: () => window.open(sponsor.website, '_blank', 'noopener') }] : []),
                ...(sponsor.website ? [{ type: 'separator' as const }] : []),
                { label: 'Delete sponsor', icon: <Trash size={16} />, tone: 'danger' as const, onSelect: () => setConfirmDelete(true) },
              ]}
            />
          ) : undefined
        }
        footer={
          notFound ? undefined : (
            <>
              <span className={cn('mr-auto text-meta text-ink-3 transition-opacity', dirty ? 'opacity-100' : 'opacity-0')} aria-live="polite">
                {dirty ? 'Unsaved changes' : ''}
              </span>
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                {dirty ? 'Discard' : 'Close'}
              </Button>
              <Button variant="primary" loading={save.isPending && !invite.isPending} disabled={busy || uploading} onClick={() => void persist()}>
                {isNew ? 'Add sponsor' : 'Save changes'}
              </Button>
            </>
          )
        }
      >
        {notFound ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-title text-ink">This sponsor isn’t on the board anymore</p>
            <p className="mt-1 text-ui text-ink-2">It may have been deleted by someone else.</p>
          </div>
        ) : (
          <div>
            {!isNew && (
              <div className="flex flex-col gap-3 bg-sunken/40 px-6 py-4 sm:flex-row sm:flex-wrap sm:items-center">
                <Button variant="primary" icon={<EnvelopeSimple size={16} />} loading={invite.isPending} disabled={busy || !EMAIL_RE.test(form.contactEmail.trim())} onClick={sendInvite}>
                  Send portal invite
                </Button>
                {inquiry && replyHref && (
                  <Button asChild variant="secondary">
                    <a href={replyHref}>
                      <ArrowUUpLeft size={16} />
                      Reply by email
                    </a>
                  </Button>
                )}
                <span className="text-meta text-ink-3 sm:ml-1">
                  {!EMAIL_RE.test(form.contactEmail.trim())
                    ? 'Add a contact email to send a portal invite'
                    : invitedAt
                      ? `Invited ${fmtRelative(invitedAt)}`
                      : 'No portal invite sent yet'}
                </span>
              </div>
            )}

            {inquiry && sponsor && (
              <figure className="mx-6 mt-6 rounded-lg border-l-[3px] border-info/50 bg-sunken px-5 py-4">
                <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-info">
                    <EnvelopeSimple size={14} weight="bold" />
                    Website inquiry
                  </span>
                  {sponsor.createdAt && (
                    <span>
                      Received {fmtDate(sponsor.createdAt)} ({fmtRelative(sponsor.createdAt)})
                    </span>
                  )}
                </figcaption>
                <blockquote className="mt-2.5 whitespace-pre-line text-pretty text-body text-ink">“{sponsor.inquiryMessage.trim()}”</blockquote>
                <p className="mt-2.5 text-meta text-ink-2">
                  {sponsor.contactName || 'Contact'}, {sponsor.companyName} · asked about {sponsor.tier ?? 'a package'}
                </p>
              </figure>
            )}

            <fieldset disabled={busy} className="contents">
              <Section title="Sponsorship">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Company" error={nameError} className="sm:col-span-2">
                    {fid => <Input id={fid} value={form.companyName} onChange={e => set('companyName', e.target.value)} invalid={!!nameError} autoFocus={isNew} />}
                  </Field>
                  <Field label="Tier" hint={pkg ? `${pkg.taken} of ${pkg.spots} ${pkg.spots === 1 ? 'spot' : 'spots'} taken · ${pkg.passes} passes in the package` : undefined}>
                    {fid => (
                      <Select
                        id={fid}
                        value={form.tier}
                        onChange={e => {
                          const tier = e.target.value as Form['tier'];
                          const p = packages.find(x => x.tier === tier);
                          setForm(f => ({ ...f, tier, ...(isNew && p ? { amount: String(p.price), staffPasses: String(p.passes) } : {}) }));
                        }}
                      >
                        {TIERS.map(t => (
                          <option key={t}>{t}</option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Amount">
                    {fid => (
                      <span className="relative block">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-body text-ink-3">$</span>
                        <Input id={fid} type="number" min={0} step={500} inputMode="numeric" value={form.amount} onChange={e => set('amount', e.target.value)} className="tabular pl-7" />
                      </span>
                    )}
                  </Field>
                  <Field label="Status">
                    {fid => (
                      <Select id={fid} value={form.status} onChange={e => set('status', e.target.value as SponsorStatus)}>
                        <option>Prospect</option>
                        <option>Committed</option>
                        <option>Paid</option>
                      </Select>
                    )}
                  </Field>
                  <Field label="Source">
                    {fid => (
                      <Select id={fid} value={form.source} onChange={e => set('source', e.target.value as Source)}>
                        <option>Outreach</option>
                        <option>Website inquiry</option>
                      </Select>
                    )}
                  </Field>
                  <Field label="Booth" optional>
                    {fid => <Input id={fid} value={form.boothNumber} onChange={e => set('boothNumber', e.target.value.toUpperCase())} className="font-mono" placeholder="e.g. G4" />}
                  </Field>
                  <Field label="Staff passes">
                    {fid => <Input id={fid} type="number" min={0} inputMode="numeric" value={form.staffPasses} onChange={e => set('staffPasses', e.target.value)} className="tabular" />}
                  </Field>
                </div>
              </Section>

              <Section title="Contact">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Contact name">
                    {fid => <Input id={fid} value={form.contactName} onChange={e => set('contactName', e.target.value)} />}
                  </Field>
                  <Field label="Contact email" error={emailError} hint="They sign in to the sponsor portal with it.">
                    {fid => <Input id={fid} type="email" value={form.contactEmail} onChange={e => set('contactEmail', e.target.value)} invalid={!!emailError} />}
                  </Field>
                </div>
                <Field label="Website" optional>
                  {fid => <Input id={fid} value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://" />}
                </Field>
              </Section>

              <Section title="On the site" description="The logo and description appear on the Event Site sponsors page.">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex h-20 w-full items-center justify-center rounded-lg border border-line bg-paper px-5 sm:w-60">
                    <span className="flex h-10 max-w-full items-center text-[22px] text-ink">
                      <Wordmark name={form.companyName.trim() || 'Company'} logo={form.logo} className={form.logo ? 'h-full w-auto' : 'truncate'} />
                    </span>
                    {uploading && (
                      <span className="absolute inset-0 grid place-items-center rounded-lg bg-card/70">
                        <Spinner className="size-5 text-ink-2" />
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" icon={<UploadSimple size={16} />} onClick={() => logoInput.current?.click()} disabled={uploading}>
                        {form.logo ? 'Replace logo' : 'Upload logo'}
                      </Button>
                      {form.logo && (
                        <Button size="sm" variant="ghost" onClick={() => set('logo', null)} disabled={uploading}>
                          Use wordmark
                        </Button>
                      )}
                    </div>
                    <p className="text-meta text-ink-3">{form.logo ? 'Transparent SVG or PNG looks best.' : 'Without a logo, the name is set as a wordmark.'}</p>
                  </div>
                  <input ref={logoInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={e => void pickLogo(e.target.files?.[0])} />
                </div>
                <Field label="Description" optional>
                  {fid => <Textarea id={fid} value={form.description} onChange={e => set('description', e.target.value)} rows={3} placeholder="One or two sentences about what they do." />}
                </Field>
              </Section>
            </fieldset>

            {sponsor && (
              <Section
                title="Booth staff"
                description={
                  <span className="tabular">
                    {activeStaff} of {plural(allowance, 'pass', 'passes')} used
                  </span>
                }
                action={
                  <Button size="sm" icon={<UserPlus size={16} />} onClick={() => setAddingStaff(true)} disabled={addingStaff || full || !hasCompTicket || busy}>
                    Add staff
                  </Button>
                }
              >
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line">
                  <motion.div
                    className={cn('h-full rounded-full', activeStaff > allowance ? 'bg-warning' : 'bg-ink')}
                    initial={{ width: 0 }}
                    animate={{ width: `${allowance ? Math.min(100, (activeStaff / allowance) * 100) : 0}%` }}
                    transition={{ duration: 0.6, ease: easeOutExpo }}
                  />
                </div>
                {!hasCompTicket ? (
                  <p className="text-ui text-ink-2">Staff passes use a hidden free ticket. Add one on the Tickets page to register staff.</p>
                ) : full && !addingStaff ? (
                  <p className="text-meta text-ink-3">
                    {allowance === 0 ? 'No staff passes in this sponsorship.' : `All ${plural(allowance, 'pass', 'passes')} are in use.`} Raise the staff passes above and save to add someone.
                  </p>
                ) : null}
                <AnimatePresence initial={false}>{addingStaff && <StaffForm key="add" sponsor={sponsor} onDone={() => setAddingStaff(false)} />}</AnimatePresence>
                {staff.length > 0 ? (
                  <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
                    {staff.map(a => (
                      <li key={a.id}>
                        <Link to={`/attendees/${a.id}`} className="flex min-h-[56px] items-center gap-3 px-4 py-2 transition-colors hover:bg-hover/70">
                          <Avatar name={a.fullName} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-ui font-semibold text-ink">{a.fullName}</span>
                            <span className="block truncate text-meta text-ink-3">{[a.jobTitle, a.email].filter(Boolean).join(' · ')}</span>
                          </span>
                          <span className="hidden font-mono text-meta text-ink-2 sm:block">{a.code}</span>
                          <StatusBadge status={a.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !addingStaff && <p className="text-ui text-ink-3">No one registered yet. Staff get a free pass and their ticket by email.</p>
                )}
              </Section>
            )}

            <Section title="Internal notes" description="Only the team sees these.">
              <Textarea aria-label="Internal notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} disabled={busy} placeholder="Invoice details, what they asked for, next follow-up." />
            </Section>
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${sponsor?.companyName ?? 'this sponsor'}?`}
        description={
          staff.length
            ? `It comes off the board and the public sponsors page. ${plural(staff.length, 'staff member')} keep${staff.length === 1 ? 's' : ''} their ticket.`
            : 'It comes off the board and the public sponsors page for good.'
        }
        confirmLabel="Delete sponsor"
        pending={remove.isPending}
        onConfirm={() =>
          sponsor &&
          remove.mutate(sponsor.id, {
            onSuccess: () => {
              toast.success(`${sponsor.companyName} deleted`);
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
