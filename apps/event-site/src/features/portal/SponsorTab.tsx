import { UploadSimple, UserMinus, UserPlus } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { EVENT } from '@project/shared/event';
import { EMAIL_RE, firstName, normalizeEmail, plural } from '@project/shared/format';
import { Avatar, Badge, Button, Card, ConfirmDialog, Field, Input, StatusBadge, Textarea, Tooltip, Wordmark, cn, easeOutExpo } from '@project/shared/ui';
import { apiError } from '../../lib/errors';
import { useAddSponsorStaff, useRemoveSponsorStaff, useSaveSponsorProfile, type PortalSponsor } from './queries';

const DESCRIPTION_MAX = 600;

export function SponsorTab({ sponsors, me }: { sponsors: PortalSponsor[]; me: string }) {
  return (
    <div className="flex flex-col gap-14">
      {sponsors.map(s => (
        <SponsorBlock key={s.id} sponsor={s} me={me} />
      ))}
    </div>
  );
}

function SponsorBlock({ sponsor, me }: { sponsor: PortalSponsor; me: string }) {
  return (
    <section aria-label={sponsor.companyName} className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="grid h-20 w-full shrink-0 place-items-center rounded-xl bg-paper px-4 ring-1 ring-line sm:w-48">
          <Wordmark name={sponsor.companyName} logo={sponsor.logo} className="max-h-[60%] max-w-[85%] text-[24px] text-ink" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[26px] font-semibold tracking-[-0.025em] text-ink">{sponsor.companyName}</h2>
            {sponsor.tier && <Badge tone="neutral">{sponsor.tier} sponsor</Badge>}
          </div>
          <p className="mt-1 text-ui text-ink-2">You’re the contact for this sponsorship, so you can edit the listing and hand out passes.</p>
        </div>
        <div className="shrink-0 sm:text-right">
          <div className="text-micro uppercase text-ink-3">Booth</div>
          <div className="mt-1 font-mono text-[22px] font-semibold text-ink">{sponsor.boothNumber || 'TBC'}</div>
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProfileForm sponsor={sponsor} />
        </div>
        <div className="lg:col-span-5">
          <StaffPasses sponsor={sponsor} me={me} />
        </div>
      </div>
    </section>
  );
}

function ProfileForm({ sponsor }: { sponsor: PortalSponsor }) {
  const [website, setWebsite] = useState(sponsor.website);
  const [description, setDescription] = useState(sponsor.description);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(sponsor.logo);
  const [uploading, setUploading] = useState(false);
  const save = useSaveSponsorProfile();
  const { upload } = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = website !== sponsor.website || description !== sponsor.description || !!logoUrl;
  const tooLong = description.length > DESCRIPTION_MAX;

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Choose an image: SVG, PNG or JPG.');
    const before = preview;
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      setLogoUrl((await upload(file)).url);
    } catch {
      setPreview(before);
      toast.error('Your logo didn’t upload. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (tooLong) return;
    save.mutate(
      { sponsorId: sponsor.id, website: website.trim(), description: description.trim(), logoUrl: logoUrl ?? undefined },
      {
        onSuccess: () => {
          setLogoUrl(null);
          toast.success('Company profile saved');
        },
        onError: err => toast.error(apiError(err).message),
      },
    );
  };

  return (
    <Card>
      <form onSubmit={onSubmit} className="p-5 sm:p-6">
        <h3 className="text-title text-ink">Company profile</h3>
        <p className="mt-0.5 text-meta text-ink-3">Shown on the sponsors page and the home page.</p>

        <fieldset disabled={save.isPending} className="mt-5 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <div className="relative grid h-16 w-32 shrink-0 place-items-center overflow-hidden rounded-lg bg-paper px-3 ring-1 ring-line">
              <Wordmark name={sponsor.companyName} logo={preview} className="max-h-[70%] text-[16px] text-ink" />
              {uploading && <div className="skeleton absolute inset-0 opacity-70" aria-hidden />}
            </div>
            <div>
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={onLogo} tabIndex={-1} aria-hidden />
              <Button type="button" size="sm" variant="secondary" loading={uploading} icon={<UploadSimple size={16} />} onClick={() => fileRef.current?.click()}>
                {preview ? 'Replace logo' : 'Upload logo'}
              </Button>
              <p className="mt-1.5 text-meta text-ink-3">SVG or a wide PNG on a transparent background.</p>
            </div>
          </div>
          <Field label="Website">
            {id => <Input id={id} value={website} onChange={e => setWebsite(e.target.value)} placeholder="yourcompany.com" inputMode="url" />}
          </Field>
          <Field
            label="Description"
            error={tooLong ? `Keep it under ${DESCRIPTION_MAX} characters.` : null}
            hint={
              <span className="flex justify-between gap-4">
                <span>One or two sentences about what you make.</span>
                <span className="tabular shrink-0">
                  {description.length} / {DESCRIPTION_MAX}
                </span>
              </span>
            }
          >
            {id => <Textarea id={id} rows={4} value={description} onChange={e => setDescription(e.target.value)} invalid={tooLong} />}
          </Field>
        </fieldset>
        <div className="mt-6 flex justify-end">
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!dirty || uploading || tooLong}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

function StaffPasses({ sponsor, me }: { sponsor: PortalSponsor; me: string }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<PortalSponsor['staff'][number] | null>(null);
  const add = useAddSponsorStaff();
  const remove = useRemoveSponsorStaff();
  const nameRef = useRef<HTMLInputElement>(null);

  const used = sponsor.staff.length;
  const left = Math.max(0, sponsor.staffPasses - used);
  const errors = {
    fullName: fullName.trim().length < 2 ? 'Add their full name.' : null,
    email: !EMAIL_RE.test(email.trim()) ? 'Add a valid email address.' : null,
  };

  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setServerError(null);
    if (errors.fullName || errors.email) return;
    add.mutate(
      { sponsorId: sponsor.id, fullName: fullName.trim(), email: email.trim(), jobTitle: jobTitle.trim() || undefined },
      {
        onSuccess: r => {
          toast.success(`${firstName(r.fullName)} added. Their ticket is on its way.`);
          setFullName('');
          setEmail('');
          setJobTitle('');
          setTried(false);
          nameRef.current?.focus();
        },
        onError: err => setServerError(apiError(err).message),
      },
    );
  };

  return (
    <Card>
      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-title text-ink">Staff passes</h3>
          <span className="tabular text-meta text-ink-2">
            <span className="font-semibold text-ink">{used}</span> of {sponsor.staffPasses} used
          </span>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {Array.from({ length: sponsor.staffPasses }).map((_, i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', i < used ? 'bg-ink' : 'bg-sunken ring-1 ring-inset ring-line')} />
          ))}
        </div>
        <p className="mt-2 text-meta text-ink-3">{left > 0 ? `${plural(left, 'pass', 'passes')} left to give out` : 'Every pass is in use'}</p>
      </div>

      <ul className="border-t border-line">
        <AnimatePresence initial={false}>
          {sponsor.staff.map(s => {
            const isMe = normalizeEmail(s.email) === normalizeEmail(me);
            return (
              <motion.li
                key={s.attendeeId}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: easeOutExpo }}
                className="overflow-hidden border-b border-line last:border-b-0"
              >
                <div className="flex items-center gap-3 px-5 py-3 sm:px-6">
                  <Avatar name={s.fullName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-ui font-semibold text-ink">{s.fullName}</span>
                      {isMe && <Badge tone="neutral">You</Badge>}
                    </div>
                    <div className="flex items-center gap-2 text-meta text-ink-3">
                      <span className="font-mono text-ink-2">{s.code}</span>
                      <span className="truncate">{s.jobTitle || s.email}</span>
                    </div>
                  </div>
                  {s.checkedIn ? <Badge tone="success">Checked in</Badge> : s.status !== 'Confirmed' && <StatusBadge status={s.status} />}
                  {!isMe && !s.checkedIn && (
                    <Tooltip content="Remove pass">
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${s.fullName}’s pass`} onClick={() => setRemoving(s)}>
                        <UserMinus size={16} />
                      </Button>
                    </Tooltip>
                  )}
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <div className="border-t border-line bg-paper/50 p-5 sm:p-6">
        {left > 0 ? (
          <form noValidate onSubmit={onAdd}>
            <h4 className="text-ui font-semibold text-ink">Add a staff member</h4>
            <p className="mt-0.5 text-meta text-ink-3">They get a free pass and their ticket by email.</p>
            <fieldset disabled={add.isPending} className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Full name" error={tried ? errors.fullName : null}>
                {id => <Input id={id} ref={nameRef} value={fullName} onChange={e => setFullName(e.target.value)} invalid={!!(tried && errors.fullName)} />}
              </Field>
              <Field label="Email" error={tried ? errors.email : serverError}>
                {id => (
                  <Input
                    id={id}
                    type="email"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setServerError(null);
                    }}
                    invalid={!!((tried && errors.email) || serverError)}
                  />
                )}
              </Field>
              <Field label="Job title" optional className="sm:col-span-2">
                {id => <Input id={id} value={jobTitle} onChange={e => setJobTitle(e.target.value)} />}
              </Field>
            </fieldset>
            <Button type="submit" variant="primary" className="mt-4" loading={add.isPending} icon={<UserPlus size={16} />}>
              Add staff member
            </Button>
          </form>
        ) : (
          <p className="text-ui text-ink-2">
            Need more passes? Remove someone to free one up, or write to{' '}
            <a href={`mailto:${EVENT.organizer.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">
              {EVENT.organizer.email}
            </a>
            .
          </p>
        )}
      </div>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={o => !o && setRemoving(null)}
        title={`Remove ${firstName(removing?.fullName)}’s pass?`}
        description={`${removing?.fullName ?? 'Their'} registration is cancelled and they’ll get an email saying so. The pass is free to give to someone else.`}
        confirmLabel="Remove pass"
        pending={remove.isPending}
        onConfirm={() =>
          removing &&
          remove.mutate(
            { sponsorId: sponsor.id, attendeeId: removing.attendeeId },
            {
              onSuccess: () => {
                toast.success(`${firstName(removing.fullName)}’s pass removed`);
                setRemoving(null);
              },
              onError: err => toast.error(apiError(err).message),
            },
          )
        }
      />
    </Card>
  );
}
