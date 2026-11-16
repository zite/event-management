import { Check, EnvelopeSimple, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EVENT } from '@project/shared/event';
import { EMAIL_RE, firstName, fmtMoney } from '@project/shared/format';
import { Button, Field, Input, Skeleton, Textarea, cn, easeOutExpo, springSnappy } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { apiError } from '../../lib/errors';
import { availability, useSubmitInquiry, type SponsorPackageView } from './queries';

type Form = { companyName: string; contactName: string; contactEmail: string; website: string; message: string; website2: string };

const EMPTY: Form = { companyName: '', contactName: '', contactEmail: '', website: '', message: '', website2: '' };

export function InquiryForm({
  packages,
  loading,
  tier,
  onTier,
  focusTick,
}: {
  packages?: SponsorPackageView[];
  loading: boolean;
  tier: string | null;
  onTier: (t: string) => void;
  focusTick: number;
}) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof Form | 'tier', boolean>>>({});
  const [tried, setTried] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ name: string; tier: string } | null>(null);
  const submit = useSubmitInquiry();
  const companyRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // "Choose Gold" scrolls here; put the cursor in the first field once the scroll lands.
  useEffect(() => {
    if (!focusTick) return;
    const t = setTimeout(() => companyRef.current?.focus({ preventScroll: true }), 650);
    return () => clearTimeout(t);
  }, [focusTick]);

  const chosen = packages?.find(p => p.tier === tier && p.left > 0) ?? null;

  const errors = {
    companyName: form.companyName.trim().length < 2 ? 'Add your company’s name.' : null,
    contactName: form.contactName.trim().length < 2 ? 'Add your name so we know who to reply to.' : null,
    contactEmail: !form.contactEmail.trim()
      ? 'Add your work email.'
      : !EMAIL_RE.test(form.contactEmail.trim())
        ? 'That email doesn’t look right. Check it for typos.'
        : null,
    tier: chosen ? null : 'Choose a package. You can change your mind on the call.',
  };
  const show = (k: keyof typeof errors) => (touched[k] || tried ? errors[k] : null);

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setForm(f => ({ ...f, [k]: e.target.value }));
    if (k === 'contactEmail') setEmailError(null);
    setFormError(null);
  };
  const blur = (k: keyof Form) => () => setTouched(t => ({ ...t, [k]: true }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const first = errors.companyName ? companyRef : errors.contactName ? nameRef : errors.contactEmail ? emailRef : null;
    if (first) return first.current?.focus();
    if (!chosen) return document.getElementById('package-choice')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    submit.mutate(
      {
        companyName: form.companyName.trim(),
        contactName: form.contactName.trim(),
        contactEmail: form.contactEmail.trim(),
        website: form.website.trim() || undefined,
        tier: chosen.tier,
        message: form.message.trim() || undefined,
        website2: form.website2,
      },
      {
        onSuccess: r => {
          setSent({ name: firstName(form.contactName), tier: r.tier });
          document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
        onError: err => {
          const { message, code } = apiError(err);
          if (code === 'CONFLICT' && /email/i.test(message)) {
            setEmailError(message);
            emailRef.current?.focus();
          } else setFormError(message);
        },
      },
    );
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div
          key="thanks"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: easeOutExpo }}
          className="rounded-3xl border border-line bg-card p-8 sm:p-12"
          role="status"
        >
          <motion.span
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...springSnappy, delay: 0.15 }}
            className="grid size-14 place-items-center rounded-full bg-success text-on-accent"
          >
            <Check size={26} weight="bold" />
          </motion.span>
          <h3 className="mt-6 text-balance font-display text-[36px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[48px]">
            Thanks, <Serif>{sent.name}.</Serif> We’ll be in touch.
          </h3>
          <p className="mt-4 max-w-lg text-body text-ink-2">
            Your {sent.tier} inquiry is with the {EVENT.shortName} team, and a copy is on its way to your inbox.
          </p>
          <div className="mt-8 border-t border-line pt-6">
            <div className="text-micro uppercase text-ink-3">What happens next</div>
            <ul className="mt-4 flex flex-col gap-3 text-ui text-ink">
              <li className="flex gap-3">
                <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-meta font-semibold text-ink-2">1</span>
                We reply within two working days with availability and a time to talk.
              </li>
              <li className="flex gap-3">
                <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-meta font-semibold text-ink-2">2</span>
                Once you say yes, we hold your spot and send the paperwork.
              </li>
            </ul>
          </div>
          <a
            href={`mailto:${EVENT.organizer.email}`}
            className="mt-8 inline-flex items-center gap-2 text-ui font-semibold text-accent underline-offset-4 hover:underline"
          >
            <EnvelopeSimple size={16} />
            {EVENT.organizer.email}
          </a>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
          className="rounded-3xl border border-line bg-card p-6 sm:p-10"
          aria-label="Sponsorship inquiry"
        >
          <fieldset disabled={submit.isPending} className="grid gap-5 sm:grid-cols-2">
            <Field label="Company" error={show('companyName')}>
              {id => (
                <Input
                  id={id}
                  ref={companyRef}
                  autoComplete="organization"
                  value={form.companyName}
                  onChange={set('companyName')}
                  onBlur={blur('companyName')}
                  invalid={!!show('companyName')}
                />
              )}
            </Field>
            <Field label="Your name" error={show('contactName')}>
              {id => (
                <Input
                  id={id}
                  ref={nameRef}
                  autoComplete="name"
                  value={form.contactName}
                  onChange={set('contactName')}
                  onBlur={blur('contactName')}
                  invalid={!!show('contactName')}
                />
              )}
            </Field>
            <Field label="Work email" error={emailError ?? show('contactEmail')}>
              {id => (
                <Input
                  id={id}
                  ref={emailRef}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.contactEmail}
                  onChange={set('contactEmail')}
                  onBlur={blur('contactEmail')}
                  invalid={!!(emailError ?? show('contactEmail'))}
                  placeholder="you@company.com"
                />
              )}
            </Field>
            <Field label="Website" optional>
              {id => <Input id={id} inputMode="url" autoComplete="url" value={form.website} onChange={set('website')} placeholder="company.com" />}
            </Field>

            <div id="package-choice" className="sm:col-span-2">
              <div id="package-label" className="text-meta font-semibold text-ink-2">
                Package
              </div>
              {loading || !packages ? (
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-[76px] rounded-xl" />
                  ))}
                </div>
              ) : (
                <div role="radiogroup" aria-labelledby="package-label" className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {packages.map(p => {
                    const soldOut = p.left <= 0;
                    const on = chosen?.tier === p.tier;
                    return (
                      <label
                        key={p.tier}
                        className={cn(
                          'relative flex cursor-pointer flex-col rounded-xl border px-3.5 py-3 transition-[border-color,background-color] duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
                          on ? 'border-accent bg-accent/[0.06]' : 'border-line-strong bg-card hover:border-control',
                          soldOut && 'cursor-not-allowed border-line bg-sunken/50 hover:border-line',
                        )}
                      >
                        <input
                          type="radio"
                          name="package"
                          className="sr-only"
                          checked={on}
                          disabled={soldOut}
                          onChange={() => {
                            onTier(p.tier);
                            setTouched(t => ({ ...t, tier: true }));
                          }}
                        />
                        <span className={cn('text-ui font-semibold', soldOut ? 'text-ink-3' : 'text-ink')}>{p.tier}</span>
                        <span className="tabular text-meta text-ink-2">{fmtMoney(p.price)}</span>
                        <span className={cn('mt-1 text-meta', soldOut ? 'font-semibold text-danger' : p.left === 1 ? 'text-warning' : 'text-ink-3')}>
                          {availability(p).label}
                        </span>
                        {on && (
                          <motion.span
                            layoutId="package-check"
                            transition={springSnappy}
                            className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-accent text-on-accent"
                            aria-hidden
                          >
                            <Check size={11} weight="bold" />
                          </motion.span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
              {show('tier') && (
                <p role="alert" className="mt-1.5 animate-pop-in text-meta text-danger">
                  {errors.tier}
                </p>
              )}
            </div>

            <Field label="Tell us what you’d like to get out of it" optional className="sm:col-span-2" hint="Hiring, launching something, meeting customers: whatever matters most.">
              {id => <Textarea id={id} rows={5} value={form.message} onChange={set('message')} maxLength={4000} />}
            </Field>

            {/* People never see this field. Bots fill every field they find. */}
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
              <label htmlFor="website2">Leave this empty</label>
              <input id="website2" name="website2" tabIndex={-1} autoComplete="off" value={form.website2} onChange={set('website2')} />
            </div>
          </fieldset>

          <AnimatePresence>
            {formError && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl bg-danger/10 px-4 py-3 text-ui text-danger">
                  <WarningCircle size={18} className="mt-px shrink-0" />
                  {formError}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-meta text-ink-3">We only use your details to reply to this inquiry.</p>
            <Button type="submit" variant="primary" size="lg" loading={submit.isPending} className="sm:min-w-[180px]">
              {submit.isPending ? 'Sending' : 'Send inquiry'}
            </Button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
