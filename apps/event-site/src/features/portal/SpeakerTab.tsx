import { Check, Clock, File, MapPin, Plus, UploadSimple, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { EVENT } from '@project/shared/event';
import { fmtDay, fmtTimeRange, plural, safeHref } from '@project/shared/format';
import { Avatar, Badge, Button, Card, Field, Input, Switch, Textarea, cn, easeOutExpo } from '@project/shared/ui';
import { apiError } from '../../lib/errors';
import { fromEventInput, toEventInput } from '../../lib/zoned';
import { useSaveSpeakerProfile, type PortalSpeaker } from './queries';

/** Same order and words as speakerMissing() on the server. */
const CHECKLIST = [
  { item: 'Headshot', anchor: 'speaker-profile' },
  { item: 'Bio', anchor: 'speaker-profile' },
  { item: 'Job title', anchor: 'speaker-profile' },
  { item: 'Travel', anchor: 'speaker-travel' },
  { item: 'Slides', anchor: 'speaker-av' },
];

const BIO_MIN = 40;
const BIO_MAX = 1200;
const MAX_UPLOAD = 25 * 1024 * 1024;

type Slide = { url: string; filename: string };

type Draft = {
  jobTitle: string;
  company: string;
  linkedIn: string;
  bio: string;
  headshotUrl: string | null;
  arrival: string;
  departure: string;
  needsHotel: boolean;
  avNeeds: string;
  slides: Slide[];
};

const fromSpeaker = (s: PortalSpeaker): Draft => ({
  jobTitle: s.jobTitle,
  company: s.company,
  linkedIn: s.linkedIn,
  bio: s.bio,
  headshotUrl: null,
  arrival: toEventInput(s.arrival),
  departure: toEventInput(s.departure),
  needsHotel: s.needsHotel,
  avNeeds: s.avNeeds,
  slides: s.slides,
});

export function SpeakerTab({ speaker }: { speaker: PortalSpeaker }) {
  const initial = useMemo(() => fromSpeaker(speaker), [speaker]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [preview, setPreview] = useState<string | null>(speaker.headshot);
  const [uploading, setUploading] = useState<'headshot' | 'slides' | null>(null);
  const [tried, setTried] = useState(false);
  const save = useSaveSpeakerProfile();
  const { upload } = useUpload();
  const headshotInput = useRef<HTMLInputElement>(null);
  const slidesInput = useRef<HTMLInputElement>(null);

  // A save brings back fresh data: start the form over from what was stored.
  const initialKey = JSON.stringify(initial);
  useEffect(() => {
    setDraft(JSON.parse(initialKey) as Draft);
    setPreview(speaker.headshot);
  }, [initialKey, speaker.headshot]);

  const dirty = JSON.stringify(draft) !== initialKey;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft(d => ({ ...d, [k]: v }));

  const travelError =
    draft.arrival && draft.departure && draft.departure < draft.arrival ? 'Departure has to be after arrival.' : null;
  const bioError = draft.bio.length > BIO_MAX ? `Keep it under ${BIO_MAX} characters.` : null;

  const onHeadshot = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Choose an image: JPG, PNG or WebP.');
    if (file.size > MAX_UPLOAD) return toast.error('That photo is over 25 MB. Try a smaller one.');
    const before = preview;
    setPreview(URL.createObjectURL(file));
    setUploading('headshot');
    try {
      const { url } = await upload(file);
      set('headshotUrl', url);
    } catch {
      setPreview(before);
      toast.error('Your photo didn’t upload. Check your connection and try again.');
    } finally {
      setUploading(null);
    }
  };

  const onSlides = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    const tooBig = files.find(f => f.size > MAX_UPLOAD);
    if (tooBig) return toast.error(`${tooBig.name} is over 25 MB. Share a link in AV needs instead.`);
    setUploading('slides');
    try {
      const added = await Promise.all(files.map(async f => ({ url: (await upload(f)).url, filename: f.name })));
      setDraft(d => ({ ...d, slides: [...d.slides, ...added] }));
    } catch {
      toast.error('Your slides didn’t upload. Check your connection and try again.');
    } finally {
      setUploading(null);
    }
  };

  const onSave = () => {
    setTried(true);
    if (travelError || bioError) return toast.error(travelError ?? bioError ?? '');
    save.mutate(
      {
        jobTitle: draft.jobTitle.trim(),
        company: draft.company.trim(),
        linkedIn: draft.linkedIn.trim(),
        bio: draft.bio.trim(),
        headshotUrl: draft.headshotUrl ?? undefined,
        arrival: draft.arrival ? fromEventInput(draft.arrival) : null,
        departure: draft.departure ? fromEventInput(draft.departure) : null,
        needsHotel: draft.needsHotel,
        avNeeds: draft.avNeeds.trim(),
        slides: JSON.stringify(draft.slides) !== JSON.stringify(initial.slides) ? draft.slides : undefined,
      },
      {
        onSuccess: r => toast.success(r.missing.length ? `Profile saved. Still to send: ${r.missing.join(', ').toLowerCase()}.` : 'Profile saved. You’re all set.'),
        onError: err => toast.error(apiError(err).message),
      },
    );
  };

  const busy = save.isPending || uploading !== null;

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-24 lg:col-span-4">
        <Checklist missing={speaker.missing} />
      </div>

      <div className="flex flex-col gap-6 lg:col-span-8">
        <Section id="speaker-profile" title="Profile" description="How you appear on the speakers page and in the printed program.">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex shrink-0 flex-col items-center gap-3 sm:w-36">
              <div className="relative">
                <Avatar name={speaker.fullName} src={preview} size="2xl" square className="!size-32 !rounded-2xl" />
                {uploading === 'headshot' && <div className="skeleton absolute inset-0 rounded-2xl opacity-70" aria-hidden />}
              </div>
              <input ref={headshotInput} type="file" accept="image/*" className="sr-only" onChange={onHeadshot} tabIndex={-1} aria-hidden />
              <Button
                size="sm"
                variant="secondary"
                loading={uploading === 'headshot'}
                icon={<UploadSimple size={16} />}
                onClick={() => headshotInput.current?.click()}
                disabled={busy}
              >
                {preview ? 'Replace photo' : 'Upload photo'}
              </Button>
              <p className="text-center text-meta text-ink-3">Square, at least 800 px.</p>
            </div>
            <div className="grid min-w-0 flex-1 gap-5 sm:grid-cols-2">
              <Field label="Job title">{id => <Input id={id} value={draft.jobTitle} onChange={e => set('jobTitle', e.target.value)} disabled={save.isPending} />}</Field>
              <Field label="Company">{id => <Input id={id} value={draft.company} onChange={e => set('company', e.target.value)} disabled={save.isPending} />}</Field>
              <Field label="LinkedIn" optional className="sm:col-span-2">
                {id => (
                  <Input
                    id={id}
                    value={draft.linkedIn}
                    onChange={e => set('linkedIn', e.target.value)}
                    placeholder="linkedin.com/in/yourname"
                    disabled={save.isPending}
                  />
                )}
              </Field>
              <Field
                label="Bio"
                className="sm:col-span-2"
                error={tried ? bioError : null}
                hint={
                  <span className="flex justify-between gap-4">
                    <span>{draft.bio.trim().length < BIO_MIN ? `At least ${BIO_MIN} characters. Third person reads best.` : 'Third person reads best.'}</span>
                    <span className={cn('tabular shrink-0', draft.bio.length > BIO_MAX && 'text-danger')}>
                      {draft.bio.length} / {BIO_MAX}
                    </span>
                  </span>
                }
              >
                {id => <Textarea id={id} rows={6} value={draft.bio} onChange={e => set('bio', e.target.value)} disabled={save.isPending} invalid={!!(tried && bioError)} />}
              </Field>
            </div>
          </div>
        </Section>

        <Section title="Your sessions" description="Set by the program team. Write to us if something looks wrong.">
          {speaker.sessions.length === 0 ? (
            <p className="text-ui text-ink-2">No sessions yet. The team will add yours here.</p>
          ) : (
            <ul className="-my-1 divide-y divide-line">
              {speaker.sessions.map(s => (
                <li key={s.id} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-6">
                  <div className="tabular w-48 shrink-0 text-meta text-ink-2">
                    <div className="flex items-center gap-1.5 font-semibold text-ink">{fmtDay(s.startsAt) || 'Time to be set'}</div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-ink-3" />
                      {fmtTimeRange(s.startsAt, s.endsAt)} {s.startsAt ? EVENT.timezoneLabel : ''}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-ui font-semibold text-ink">{s.title}</div>
                    {s.roomName && (
                      <div className="flex items-center gap-1.5 text-meta text-ink-2">
                        <MapPin size={13} className="text-ink-3" />
                        {s.roomName}
                      </div>
                    )}
                  </div>
                  {s.status !== 'Published' && <Badge tone="neutral">Not public yet</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="speaker-travel" title="Travel" description={`Times are in ${EVENT.timezoneLabel}, the venue’s time zone. We book hotels for speakers who need one.`}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Arrival">
              {id => <Input id={id} type="datetime-local" value={draft.arrival} onChange={e => set('arrival', e.target.value)} disabled={save.isPending} />}
            </Field>
            <Field label="Departure" error={travelError}>
              {id => (
                <Input
                  id={id}
                  type="datetime-local"
                  value={draft.departure}
                  min={draft.arrival || undefined}
                  onChange={e => set('departure', e.target.value)}
                  disabled={save.isPending}
                  invalid={!!travelError}
                />
              )}
            </Field>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-paper/60 px-4 py-3 sm:col-span-2">
              <span>
                <span className="block text-ui font-semibold text-ink">I need a hotel room</span>
                <span className="block text-meta text-ink-3">We’ll book it near {EVENT.venue.name} and email you the details.</span>
              </span>
              <Switch checked={draft.needsHotel} onCheckedChange={v => set('needsHotel', v)} disabled={save.isPending} label="I need a hotel room" />
            </label>
          </div>
        </Section>

        <Section id="speaker-av" title="AV and slides" description="Upload your deck by the week before. We load it on the stage laptop for you.">
          <div className="flex flex-col gap-5">
            <Field label="AV needs" optional hint="Clicker, audio from your laptop, a lapel mic, anything else.">
              {id => <Textarea id={id} rows={3} value={draft.avNeeds} onChange={e => set('avNeeds', e.target.value)} disabled={save.isPending} />}
            </Field>
            <div>
              <div className="text-meta font-semibold text-ink-2">Slides</div>
              <ul className="mt-2 flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {draft.slides.map((f, i) => (
                    <motion.li
                      key={`${f.url}-${i}`}
                      layout
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-3 rounded-lg border border-line bg-paper/60 px-3 py-2.5"
                    >
                      <File size={18} className="shrink-0 text-ink-3" />
                      <a href={safeHref(f.url)} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-ui font-semibold text-ink hover:underline">
                        {f.filename}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${f.filename}`}
                        disabled={busy}
                        onClick={() => set('slides', draft.slides.filter((_, j) => j !== i))}
                      >
                        <X size={16} />
                      </Button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {draft.slides.length === 0 && <p className="mt-1 text-ui text-ink-3">Nothing uploaded yet.</p>}
              <input
                ref={slidesInput}
                type="file"
                multiple
                accept=".pdf,.key,.ppt,.pptx,.odp,image/*"
                className="sr-only"
                onChange={onSlides}
                tabIndex={-1}
                aria-hidden
              />
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                loading={uploading === 'slides'}
                icon={<Plus size={16} />}
                disabled={busy}
                onClick={() => slidesInput.current?.click()}
              >
                Add slides
              </Button>
            </div>
          </div>
        </Section>

        <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 rounded-2xl border border-line bg-card/95 px-5 py-3.5 shadow-pop backdrop-blur-md">
          <span className="text-ui text-ink-2" aria-live="polite">
            {uploading ? 'Uploading…' : dirty ? 'You have unsaved changes' : 'Everything is saved'}
          </span>
          <div className="flex gap-2">
            {dirty && (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setDraft(initial);
                  setPreview(speaker.headshot);
                  setTried(false);
                }}
              >
                Discard
              </Button>
            )}
            <Button variant="primary" loading={save.isPending} disabled={!dirty || uploading !== null} onClick={onSave}>
              Save changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, description, children }: { id?: string; title: string; description?: string; children: ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-24 p-5 sm:p-6">
      <h2 className="text-title text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-meta text-ink-3">{description}</p>}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function Checklist({ missing }: { missing: string[] }) {
  const done = CHECKLIST.length - missing.length;
  const complete = missing.length === 0;
  return (
    <Card className="overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="text-micro uppercase text-ink-3">Before the event</div>
        <h2 className="mt-2 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          {complete ? 'You’re all set' : `${plural(missing.length, 'thing')} still to send`}
        </h2>
        <p className="mt-1 text-meta text-ink-3">{complete ? 'Thank you. We have everything we need from you.' : 'We use these for the site, the program and your travel.'}</p>
        <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-sunken ring-1 ring-inset ring-line" aria-hidden>
          <motion.div
            className={cn('h-full rounded-full', complete ? 'bg-success' : 'bg-ink')}
            initial={{ width: 0 }}
            animate={{ width: `${(done / CHECKLIST.length) * 100}%` }}
            transition={{ duration: 0.8, ease: easeOutExpo }}
          />
        </div>
        <div className="tabular mt-2 text-meta text-ink-2">
          {done} of {CHECKLIST.length} done
        </div>
      </div>
      <ul className="border-t border-line">
        {CHECKLIST.map(c => {
          const ok = !missing.includes(c.item);
          return (
            <li key={c.item} className="border-b border-line last:border-b-0">
              <a href={`#${c.anchor}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-hover/60 sm:px-6">
                <span
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-full',
                    ok ? 'bg-success text-on-accent' : 'border border-dashed border-control',
                  )}
                >
                  {ok && <Check size={11} weight="bold" />}
                </span>
                <span className={cn('flex-1 text-ui', ok ? 'text-ink-2' : 'font-semibold text-ink')}>{c.item}</span>
                <span className={cn('text-meta', ok ? 'text-success' : 'text-warning')}>{ok ? 'Done' : 'Missing'}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
