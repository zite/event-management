import {
  ArrowSquareOut,
  CalendarBlank,
  DotsThree,
  DownloadSimple,
  EnvelopeSimple,
  FilePdf,
  Image as ImageIcon,
  Trash,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { dayKey } from '@project/shared/event';
import { EMAIL_RE, firstName, fmtDay, fmtRelative, fmtTimeRange, plural, safeHref } from '@project/shared/format';
import { Avatar, Button, ConfirmDialog, Field, Input, Menu, Select, Sheet, Spinner, StatusBadge, Switch, Textarea, cn } from '@project/shared/ui';
import { Link, navigate } from '../../lib/router';
import { fromDateTimeInput, toDateTimeInput } from '../agenda/time';
import { Completeness } from './Completeness';
import { useDeleteSpeaker, useInviteSpeaker, useSaveSpeaker, type Speaker } from './queries';
import { errorText } from '@project/shared/errors';

type Status = Speaker['status'];
type Attachment = { url: string; filename: string };

type Form = {
  fullName: string;
  email: string;
  jobTitle: string;
  company: string;
  linkedIn: string;
  bio: string;
  status: Status;
  featured: boolean;
  arrival: string;
  departure: string;
  needsHotel: boolean;
  avNeeds: string;
  internalNotes: string;
  headshot: string | null;
  slides: Attachment[];
};

const toForm = (s: Speaker | null): Form => ({
  fullName: s?.fullName ?? '',
  email: s?.email ?? '',
  jobTitle: s?.jobTitle ?? '',
  company: s?.company ?? '',
  linkedIn: s?.linkedIn ?? '',
  bio: s?.bio ?? '',
  status: s?.status ?? 'Invited',
  featured: s?.featured ?? false,
  arrival: toDateTimeInput(s?.arrival),
  departure: toDateTimeInput(s?.departure),
  needsHotel: s?.needsHotel ?? false,
  avNeeds: s?.avNeeds ?? '',
  internalNotes: s?.internalNotes ?? '',
  headshot: s?.headshot ?? null,
  slides: s?.slides ?? [],
});

function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line px-6 py-6">
      <div>
        <h3 className="text-micro uppercase text-ink-3">{title}</h3>
        {description && <p className="mt-1 text-meta text-ink-3">{description}</p>}
      </div>
      {children}
    </section>
  );
}

const isImage = (name: string) => /\.(png|jpe?g|gif|webp|avif)$/i.test(name);

export function SpeakerSheet({ open, id, speaker, onClose }: { open: boolean; id: string | null; speaker: Speaker | null; onClose: () => void }) {
  const isNew = id === 'new';
  const [form, setForm] = useState<Form>(() => toForm(speaker));
  const [initial, setInitial] = useState<Form>(() => toForm(speaker));
  const [tried, setTried] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSaveSpeaker();
  const invite = useInviteSpeaker();
  const remove = useDeleteSpeaker();
  const { upload, isUploading } = useUpload();
  const [uploading, setUploading] = useState<'headshot' | 'slides' | null>(null);
  const headshotInput = useRef<HTMLInputElement>(null);
  const slidesInput = useRef<HTMLInputElement>(null);
  const speakerId = isNew ? null : id;
  // A speaker created in this sheet keeps its form while the list refetches.
  const createdRef = useRef<string | null>(null);
  const notFound = open && !isNew && !speaker && !!id && createdRef.current !== id;

  useEffect(() => {
    if (!open || (id && id === createdRef.current)) return;
    createdRef.current = null;
    const next = toForm(speaker);
    setForm(next);
    setInitial(next);
    setTried(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(f => ({ ...f, [key]: value }));
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  const busy = save.isPending || remove.isPending || invite.isPending;
  const nameError = tried && form.fullName.trim().length < 2 ? 'Add their full name.' : null;
  const emailError = form.email.trim() && !EMAIL_RE.test(form.email.trim()) ? 'That email doesn’t look right.' : null;
  const travelError = form.arrival && form.departure && form.departure < form.arrival ? 'Departure is before arrival.' : null;
  const first = firstName(form.fullName) || 'them';
  const missing = useMemo(() => {
    const m: string[] = [];
    if (!form.headshot) m.push('Headshot');
    if (form.bio.trim().length < 40) m.push('Bio');
    if (!form.jobTitle.trim()) m.push('Job title');
    if (!form.arrival) m.push('Travel');
    if (!form.slides.length) m.push('Slides');
    return m;
  }, [form]);

  const persist = async (): Promise<string | null> => {
    setTried(true);
    if (form.fullName.trim().length < 2 || emailError || travelError) return null;
    try {
      const r = await save.mutateAsync({
        id: speakerId ?? undefined,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        jobTitle: form.jobTitle.trim(),
        company: form.company.trim(),
        linkedIn: form.linkedIn.trim(),
        bio: form.bio.trim(),
        status: form.status,
        featured: form.featured,
        arrival: fromDateTimeInput(form.arrival),
        departure: fromDateTimeInput(form.departure),
        needsHotel: form.needsHotel,
        avNeeds: form.avNeeds.trim(),
        internalNotes: form.internalNotes.trim(),
        headshotUrl: form.headshot !== initial.headshot ? form.headshot : undefined,
        slides: JSON.stringify(form.slides) !== JSON.stringify(initial.slides) ? form.slides : undefined,
      });
      const name = firstName(form.fullName);
      if (r.passIssued) toast.success(`${name} confirmed`, { description: 'Their complimentary speaker pass is registered.' });
      else if (r.passNote && form.status === 'Confirmed') toast.success(`${name} saved`, { description: r.passNote });
      else toast.success(speakerId ? `${name} saved` : `${name} added`);
      setInitial(form);
      if (!speakerId) {
        createdRef.current = r.id;
        navigate(`/speakers/${r.id}`, { replace: true });
      }
      return r.id;
    } catch (e) {
      toast.error(errorText(e, 'The speaker didn’t save.'));
      return null;
    }
  };

  const sendInvite = async () => {
    const id = dirty || !speakerId ? await persist() : speakerId;
    if (!id) return;
    invite.mutate(id, {
      onSuccess: r => {
        if (r.sent) toast.success(`Portal invite sent to ${first}`);
        else if (r.reason?.startsWith('Demo address')) toast.success('Recorded, not delivered (demo address)', { description: `Logged in Messages as a speaker invite to ${first}.` });
        else toast.error(`The invite was logged, but the email didn’t go out: ${r.reason ?? 'unknown reason'}`);
      },
      onError: e => toast.error(errorText(e)),
    });
  };

  const pickHeadshot = async (file: File | undefined) => {
    if (!file) return;
    setUploading('headshot');
    try {
      const { url } = await upload(file, file.name);
      set('headshot', url);
    } catch {
      toast.error('That photo didn’t upload. Try a JPG or PNG under 10 MB.');
    } finally {
      setUploading(null);
    }
  };

  const pickSlides = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading('slides');
    try {
      const added: Attachment[] = [];
      for (const file of Array.from(files)) {
        const { url } = await upload(file, file.name);
        added.push({ url, filename: file.name });
      }
      setForm(f => ({ ...f, slides: [...f.slides, ...added] }));
    } catch {
      toast.error('A file didn’t upload. Try again, or use a PDF.');
    } finally {
      setUploading(null);
    }
  };

  const sessions = speaker?.sessions ?? [];
  const inviteHint = invite.data?.invitedAt ? `Invited ${fmtRelative(invite.data.invitedAt)}` : speaker?.invitedAt ? `Invited ${fmtRelative(speaker.invitedAt)}` : isNew ? 'Save to send a portal invite' : 'No portal invite sent yet';

  return (
    <>
      <Sheet
        open={open}
        width="lg"
        onOpenChange={o => !o && !busy && onClose()}
        eyebrow={isNew ? 'New speaker' : 'Speaker'}
        title={
          <span className="flex min-w-0 items-center gap-3">
            <Avatar name={form.fullName || '?'} src={form.headshot} size="md" />
            <span className="truncate">{form.fullName.trim() || 'New speaker'}</span>
          </span>
        }
        actions={
          speaker ? (
            <Menu
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                  <DotsThree size={20} weight="bold" />
                </Button>
              }
              items={[
                ...(speaker.email ? [{ label: 'Email speaker', icon: <EnvelopeSimple size={16} />, onSelect: () => window.open(`mailto:${speaker.email}`) }] : []),
                ...(speaker.linkedIn ? [{ label: 'Open LinkedIn', icon: <ArrowSquareOut size={16} />, onSelect: () => window.open(speaker.linkedIn, '_blank', 'noopener') }] : []),
                { type: 'separator' as const },
                { label: 'Delete speaker', icon: <Trash size={16} />, tone: 'danger' as const, onSelect: () => setConfirmDelete(true) },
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
              <Button variant="primary" loading={save.isPending && !invite.isPending} disabled={busy || !!uploading} onClick={() => void persist()}>
                {isNew ? 'Add speaker' : 'Save changes'}
              </Button>
            </>
          )
        }
      >
        {notFound ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-title text-ink">This speaker isn’t here anymore</p>
            <p className="mt-1 text-ui text-ink-2">They may have been deleted by someone else.</p>
          </div>
        ) : (
          <form
            onSubmit={e => {
              e.preventDefault();
              void persist();
            }}
          >
            <div className="flex flex-col gap-3 bg-sunken/40 px-6 py-4 sm:flex-row sm:items-center">
              <div className="w-full sm:w-40">
                <Select aria-label="Status" value={form.status} onChange={e => set('status', e.target.value as Status)} disabled={busy} className="h-9 text-ui">
                  <option>Invited</option>
                  <option>Confirmed</option>
                  <option>Declined</option>
                </Select>
              </div>
              <Button
                variant="primary"
                icon={<EnvelopeSimple size={16} />}
                loading={invite.isPending}
                disabled={busy || isNew || !EMAIL_RE.test(form.email.trim())}
                onClick={sendInvite}
              >
                Send portal invite
              </Button>
              <span className="text-meta text-ink-3 sm:ml-1">
                {!isNew && !EMAIL_RE.test(form.email.trim()) ? 'Add an email to send a portal invite' : inviteHint}
              </span>
            </div>

            <fieldset disabled={busy} className="contents">
              <Section title="Profile" description="What the public agenda and speaker page show.">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Avatar name={form.fullName || '?'} src={form.headshot} size="xl" square className="rounded-xl" />
                    {uploading === 'headshot' && (
                      <span className="absolute inset-0 grid place-items-center rounded-xl bg-card/70">
                        <Spinner className="size-5 text-ink-2" />
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" icon={<UploadSimple size={16} />} onClick={() => headshotInput.current?.click()} disabled={!!uploading}>
                        {form.headshot ? 'Replace headshot' : 'Upload headshot'}
                      </Button>
                      {form.headshot && (
                        <Button size="sm" variant="ghost" onClick={() => set('headshot', null)} disabled={!!uploading}>
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-meta text-ink-3">Square, at least 600 × 600 px.</p>
                  </div>
                  <input ref={headshotInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={e => void pickHeadshot(e.target.files?.[0])} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" error={nameError}>
                    {id => <Input id={id} value={form.fullName} onChange={e => set('fullName', e.target.value)} invalid={!!nameError} autoFocus={isNew} />}
                  </Field>
                  <Field label="Email" error={emailError} hint="They sign in to the portal with it.">
                    {id => <Input id={id} type="email" value={form.email} onChange={e => set('email', e.target.value)} invalid={!!emailError} placeholder="name@company.com" />}
                  </Field>
                  <Field label="Job title">
                    {id => <Input id={id} value={form.jobTitle} onChange={e => set('jobTitle', e.target.value)} placeholder="VP of Product" />}
                  </Field>
                  <Field label="Company">
                    {id => <Input id={id} value={form.company} onChange={e => set('company', e.target.value)} />}
                  </Field>
                </div>
                <Field label="LinkedIn" optional>
                  {id => <Input id={id} value={form.linkedIn} onChange={e => set('linkedIn', e.target.value)} placeholder="linkedin.com/in/…" />}
                </Field>
                <Field
                  label="Bio"
                  hint={
                    <span className="flex justify-between gap-3">
                      <span>{form.bio.trim().length < 40 ? 'Two or three sentences, in the third person.' : 'Shown on the public speaker page.'}</span>
                      <span className="tabular shrink-0">{form.bio.length.toLocaleString('en-US')} characters</span>
                    </span>
                  }
                >
                  {id => <Textarea id={id} value={form.bio} onChange={e => set('bio', e.target.value)} rows={5} maxLength={2000} />}
                </Field>
                <label className="flex cursor-pointer items-start justify-between gap-4">
                  <span>
                    <span className="block text-ui font-semibold text-ink">Featured speaker</span>
                    <span className="block text-meta text-ink-3">Listed first and shown on the Event Site home page.</span>
                  </span>
                  <Switch checked={form.featured} onCheckedChange={v => set('featured', v)} label="Featured speaker" disabled={busy} />
                </label>
              </Section>

              <Section title="Sessions">
                {sessions.length === 0 ? (
                  <p className="text-ui text-ink-2">
                    Not on the agenda yet.{' '}
                    <Link to="/agenda" className="font-semibold text-accent hover:underline">
                      Open the agenda
                    </Link>{' '}
                    and add {first} to a session.
                  </p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
                    {sessions.map(s => (
                      <li key={s.id}>
                        <Link
                          to={`/agenda?${new URLSearchParams({ ...(s.startsAt ? { day: dayKey(s.startsAt) } : {}), session: s.id }).toString()}`}
                          className="flex min-h-[56px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-hover/70"
                        >
                          <CalendarBlank size={18} className="shrink-0 text-ink-3" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-ui font-semibold text-ink">{s.title}</span>
                            <span className="tabular block truncate text-meta text-ink-3">
                              {fmtDay(s.startsAt)} · {fmtTimeRange(s.startsAt, s.endsAt)}
                              {s.roomName ? ` · ${s.roomName}` : ''}
                            </span>
                          </span>
                          {s.status === 'Draft' && <StatusBadge status="Draft" />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Travel & AV" description="Venue time (PT).">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Arrival">
                    {id => <Input id={id} type="datetime-local" value={form.arrival} onChange={e => set('arrival', e.target.value)} className="tabular" />}
                  </Field>
                  <Field label="Departure" error={travelError}>
                    {id => <Input id={id} type="datetime-local" value={form.departure} onChange={e => set('departure', e.target.value)} invalid={!!travelError} className="tabular" />}
                  </Field>
                </div>
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span className="text-ui font-semibold text-ink">Needs a hotel room</span>
                  <Switch checked={form.needsHotel} onCheckedChange={v => set('needsHotel', v)} label="Needs a hotel room" disabled={busy} />
                </label>
                <Field label="AV needs" optional>
                  {id => <Textarea id={id} value={form.avNeeds} onChange={e => set('avNeeds', e.target.value)} rows={2} placeholder="Clicker, lapel mic, HDMI…" />}
                </Field>
              </Section>

              <Section title="Slides" description={form.slides.length ? `${plural(form.slides.length, 'file')} for the AV desk.` : 'Nothing uploaded yet.'}>
                {form.slides.length > 0 && (
                  <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
                    {form.slides.map((f, i) => (
                      <li key={`${f.url}-${i}`} className="flex min-h-[52px] items-center gap-3 px-4 py-2">
                        {isImage(f.filename) ? <ImageIcon size={18} className="shrink-0 text-ink-3" /> : <FilePdf size={18} className="shrink-0 text-ink-3" />}
                        <a href={safeHref(f.url)} target="_blank" rel="noreferrer" download={f.filename} className="min-w-0 flex-1 truncate text-ui font-medium text-ink hover:underline">
                          {f.filename}
                        </a>
                        <Button asChild variant="ghost" size="icon-sm" aria-label={`Download ${f.filename}`}>
                          <a href={safeHref(f.url)} target="_blank" rel="noreferrer" download={f.filename}>
                            <DownloadSimple size={16} />
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${f.filename}`}
                          onClick={() => setForm(x => ({ ...x, slides: x.slides.filter((_, j) => j !== i) }))}
                        >
                          <X size={16} />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <div>
                  <Button size="sm" icon={<UploadSimple size={16} />} loading={uploading === 'slides'} disabled={!!uploading && uploading !== 'slides'} onClick={() => slidesInput.current?.click()}>
                    {form.slides.length ? 'Upload more' : 'Upload slides'}
                  </Button>
                  <input
                    ref={slidesInput}
                    type="file"
                    multiple
                    accept=".pdf,.key,.ppt,.pptx,image/*"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={e => {
                      void pickSlides(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </Section>

              <Section title="Internal notes" description="Only the team sees these.">
                <Textarea aria-label="Internal notes" value={form.internalNotes} onChange={e => set('internalNotes', e.target.value)} rows={3} placeholder="Dinner preferences, who their contact is, anything to remember." />
              </Section>

              <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-5">
                <span className="text-micro uppercase text-ink-3">Details we have</span>
                <Completeness missing={missing} />
              </div>
            </fieldset>
            {isUploading && <span className="sr-only" aria-live="polite">Uploading</span>}
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${firstName(speaker?.fullName) || 'this speaker'}?`}
        description={
          speaker?.sessions.length
            ? `${speaker.fullName} comes off ${plural(speaker.sessions.length, 'session')} on the agenda. Their attendee pass stays registered.`
            : `${speaker?.fullName ?? 'This speaker'} is removed for good. Their attendee pass, if any, stays registered.`
        }
        confirmLabel="Delete speaker"
        pending={remove.isPending}
        onConfirm={() =>
          speaker &&
          remove.mutate(speaker.id, {
            onSuccess: () => {
              toast.success(`${speaker.fullName} deleted`);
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
