import { ArrowLeft, ArrowRight, Check, Info, Tag, Ticket, WarningCircle, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';
import type { CheckPromoCodeOutputType } from '../../functions/checkPromoCode.functions';
import { EVENT, eventDateRange } from '@project/shared/event';
import { EMAIL_RE, fmtMoney } from '@project/shared/format';
import { Button, EmptyState, ErrorState, EventMark, Field, Input, Skeleton, cn, easeOutExpo } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { Container, Eyebrow } from '../../components/Section';
import { TicketOption, isSelectable, type TicketLike } from '../../components/TicketOption';
import { apiError } from '../../lib/errors';
import { useTitle } from '../../lib/useTitle';
import { useSite, type SiteTicket } from '../site/queries';
import { useCheckPromo, useRegister } from './queries';

type Promo = Pick<CheckPromoCodeOutputType, 'code' | 'discountPercent' | 'appliesTo' | 'unlocked'>;

type Details = { fullName: string; email: string; company: string; jobTitle: string; dietaryNeeds: string };

const priceAfter = (price: number, pct: number) => Math.max(0, Math.round(price * (1 - pct / 100) * 100) / 100);

const covers = (promo: Promo | null, ticketId: string) =>
  !!promo && (promo.appliesTo === null || promo.appliesTo.includes(ticketId) || promo.unlocked.some(u => u.id === ticketId));

const listNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export function RegisterPage() {
  useTitle('Register');
  const site = useSite();
  const search = useSearch({ from: '/_app/register' });
  const navigate = useNavigate();
  const registerM = useRegister();

  const [step, setStep] = useState<1 | 2>(1);
  const [direction, setDirection] = useState(1);
  const [pickedId, setPickedId] = useState<string | null>(search.ticket ?? null);
  const [promo, setPromo] = useState<Promo | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>({ fullName: '', email: '', company: '', jobTitle: '', dietaryNeeds: '' });
  const [touched, setTouched] = useState<Partial<Record<keyof Details, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [emailTaken, setEmailTaken] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const tickets: SiteTicket[] = useMemo(() => {
    const base = site.data?.tickets ?? [];
    const extra = (promo?.unlocked ?? []).filter(u => !base.some(t => t.id === u.id)) as SiteTicket[];
    return [...extra, ...base];
  }, [site.data?.tickets, promo]);

  const selected =
    tickets.find(t => t.id === pickedId && isSelectable(t)) ?? tickets.find(t => t.state === 'On sale') ?? null;
  const applies = !!selected && covers(promo, selected.id);
  const pending = registerM.isPending;

  const go = (to: 1 | 2) => {
    setDirection(to > step ? 1 : -1);
    setStep(to);
    if (window.innerWidth < 1024) topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const errors = {
    fullName: details.fullName.trim().length < 2 ? 'Add your full name, as it should appear on your badge.' : null,
    email: !details.email.trim()
      ? 'Add your email address. Your ticket goes there.'
      : !EMAIL_RE.test(details.email.trim())
        ? 'That email doesn’t look right. Check it for typos.'
        : null,
  };
  const shown = (k: 'fullName' | 'email') => (touched[k] || submitted ? errors[k] : null);

  const set = (k: keyof Details) => (e: { target: { value: string } }) => {
    setDetails(d => ({ ...d, [k]: e.target.value }));
    if (k === 'email') setEmailTaken(null);
    setFormError(null);
  };
  const blur = (k: keyof Details) => () => setTouched(t => ({ ...t, [k]: true }));

  const onPromo = (r: Promo) => {
    setPromo(r);
    setPromoError(null);
    if (r.unlocked.length) setPickedId(r.unlocked[0].id);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return go(1);
    setSubmitted(true);
    if (errors.fullName || errors.email) {
      (errors.fullName ? nameRef : emailRef).current?.focus();
      return;
    }
    registerM.mutate(
      {
        ticketTypeId: selected.id,
        promoCode: applies && promo ? promo.code : undefined,
        fullName: details.fullName.trim(),
        email: details.email.trim(),
        company: details.company.trim() || undefined,
        jobTitle: details.jobTitle.trim() || undefined,
        dietaryNeeds: details.dietaryNeeds.trim() || undefined,
      },
      {
        onSuccess: r => navigate({ to: '/ticket/$code', params: { code: r.code }, search: { new: '1' } }),
        onError: err => {
          const { message, code } = apiError(err);
          if (code === 'CONFLICT') {
            setEmailTaken(message);
            emailRef.current?.focus();
          } else if (/\bcode\b/i.test(message)) {
            setPromoError(message);
            go(1);
          } else {
            setFormError(message);
            toast.error(message);
          }
        },
      },
    );
  };

  return (
    <Container className="pb-24 pt-10 sm:pt-16">
      <div ref={topRef} className="scroll-mt-24">
        <Eyebrow className="mb-5">Register</Eyebrow>
        <h1 className="font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.04em] text-ink sm:text-[64px]">
          Get your <Serif>ticket</Serif>
        </h1>
        <Steps step={step} onStep={s => (s === 1 || selected) && go(s)} />
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 lg:col-span-7">
          {site.isPending ? (
            <div className="flex flex-col gap-3" aria-busy aria-label="Loading tickets">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[124px] rounded-2xl" />
              ))}
            </div>
          ) : site.isError ? (
            <ErrorState title="Tickets didn’t load" error={site.error} onRetry={() => site.refetch()} />
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="Registration isn’t open"
              description={`There are no tickets on sale right now. Write to ${EVENT.organizer.email} and we’ll let you know when that changes.`}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                initial={{ opacity: 0, x: direction * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -28, transition: { duration: 0.15 } }}
                transition={{ duration: 0.38, ease: easeOutExpo }}
              >
                {step === 1 ? (
                  <section aria-labelledby="choose-ticket">
                    <h2 id="choose-ticket" className="font-display text-[26px] font-semibold tracking-[-0.025em] text-ink">
                      Choose a ticket
                    </h2>
                    <div role="radiogroup" aria-labelledby="choose-ticket" className="mt-5 flex flex-col gap-3">
                      {tickets.map(t => (
                        <TicketOption
                          key={t.id}
                          layout="row"
                          name="register-ticket"
                          ticket={t}
                          selected={selected?.id === t.id}
                          onSelect={() => setPickedId(t.id)}
                          discounted={covers(promo, t.id) && promo && promo.discountPercent > 0 ? priceAfter(t.price, promo.discountPercent) : null}
                        />
                      ))}
                    </div>

                    <PromoField
                      promo={promo}
                      ticketId={selected?.id}
                      tickets={tickets}
                      error={promoError}
                      onError={setPromoError}
                      onApplied={onPromo}
                      onClear={() => {
                        setPromo(null);
                        setPromoError(null);
                      }}
                    />

                    <MobileTotal ticket={selected} promo={applies ? promo : null} />
                    <div className="mt-8 flex justify-end">
                      <Button variant="primary" size="lg" disabled={!selected} iconRight={<ArrowRight size={18} weight="bold" />} onClick={() => go(2)}>
                        Continue
                      </Button>
                    </div>
                  </section>
                ) : (
                  <form noValidate onSubmit={submit} aria-labelledby="your-details">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 id="your-details" className="font-display text-[26px] font-semibold tracking-[-0.025em] text-ink">
                        Your details
                      </h2>
                      <button
                        type="button"
                        onClick={() => go(1)}
                        disabled={pending}
                        className="flex items-center gap-1 text-ui font-semibold text-ink-2 hover:text-ink disabled:opacity-50"
                      >
                        <ArrowLeft size={14} weight="bold" />
                        Change ticket
                      </button>
                    </div>

                    <fieldset disabled={pending} className="mt-6 grid gap-5 sm:grid-cols-2">
                      <Field label="Full name" error={shown('fullName')} className="sm:col-span-2">
                        {id => (
                          <Input
                            id={id}
                            ref={nameRef}
                            autoComplete="name"
                            value={details.fullName}
                            onChange={set('fullName')}
                            onBlur={blur('fullName')}
                            invalid={!!shown('fullName')}
                            placeholder="Ada Lovelace"
                          />
                        )}
                      </Field>
                      <Field
                        label="Email"
                        error={emailTaken ?? shown('email')}
                        hint="We’ll send your ticket and anything you need to know here."
                        className="sm:col-span-2"
                      >
                        {id => (
                          <Input
                            id={id}
                            ref={emailRef}
                            type="email"
                            autoComplete="email"
                            inputMode="email"
                            value={details.email}
                            onChange={set('email')}
                            onBlur={blur('email')}
                            invalid={!!(emailTaken ?? shown('email'))}
                            placeholder="you@company.com"
                          />
                        )}
                      </Field>
                      {emailTaken && (
                        <p className="-mt-2 text-meta text-ink-2 sm:col-span-2">
                          Lost it?{' '}
                          <Link to="/portal" className="font-semibold text-accent underline-offset-4 hover:underline">
                            Sign in to see your ticket
                          </Link>
                        </p>
                      )}
                      <Field label="Company" optional>
                        {id => <Input id={id} autoComplete="organization" value={details.company} onChange={set('company')} />}
                      </Field>
                      <Field label="Job title" optional>
                        {id => <Input id={id} autoComplete="organization-title" value={details.jobTitle} onChange={set('jobTitle')} />}
                      </Field>
                      <Field label="Dietary needs" optional hint="Lunch is on us both days. Tell us about allergies too." className="sm:col-span-2">
                        {id => (
                          <Input id={id} value={details.dietaryNeeds} onChange={set('dietaryNeeds')} placeholder="Vegetarian, gluten-free, nut allergy…" />
                        )}
                      </Field>
                    </fieldset>

                    <AnimatePresence>
                      {formError && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl bg-danger/10 px-4 py-3 text-ui text-danger">
                            <WarningCircle size={18} className="mt-px shrink-0" />
                            {formError}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <MobileTotal ticket={selected} promo={applies ? promo : null} />
                    <div className="mt-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-meta text-ink-3">
                        By registering you agree to our{' '}
                        <Link to="/faq" className="underline underline-offset-2 hover:text-ink">
                          code of conduct
                        </Link>
                        .
                      </p>
                      <Button type="submit" variant="primary" size="lg" loading={pending} className="sm:min-w-[200px]">
                        {pending ? 'Registering' : selected?.state === 'Sold out' ? 'Join the waitlist' : 'Register'}
                      </Button>
                    </div>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <Summary ticket={selected} promo={promo} applies={applies} loading={site.isPending} />
        </aside>
      </div>
    </Container>
  );
}

function Steps({ step, onStep }: { step: 1 | 2; onStep: (s: 1 | 2) => void }) {
  const items = [
    { n: 1 as const, label: 'Ticket' },
    { n: 2 as const, label: 'Your details' },
  ];
  return (
    <ol className="mt-8 flex items-center gap-3" aria-label="Steps">
      {items.map((it, i) => {
        const active = step === it.n;
        const done = step > it.n;
        return (
          <li key={it.n} className="flex items-center gap-3">
            {i > 0 && <span className={cn('h-px w-8 transition-colors sm:w-14', step > 1 ? 'bg-ink' : 'bg-line-strong')} aria-hidden />}
            <button
              type="button"
              onClick={() => onStep(it.n)}
              aria-current={active ? 'step' : undefined}
              className={cn('flex items-center gap-2 rounded-full text-ui font-semibold transition-colors', active || done ? 'text-ink' : 'text-ink-3')}
            >
              <span
                className={cn(
                  'grid size-7 place-items-center rounded-full text-meta font-semibold transition-colors duration-300',
                  active ? 'bg-ink text-paper' : done ? 'bg-success text-on-accent' : 'border border-line-strong text-ink-3',
                )}
              >
                {done ? <Check size={13} weight="bold" /> : it.n}
              </span>
              {it.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function PromoField({
  promo,
  ticketId,
  tickets,
  error,
  onError,
  onApplied,
  onClear,
}: {
  promo: Promo | null;
  ticketId?: string;
  tickets: TicketLike[];
  error: string | null;
  onError: (e: string | null) => void;
  onApplied: (p: Promo) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const check = useCheckPromo();

  const apply = (e: FormEvent) => {
    e.preventDefault();
    const code = value.trim();
    if (!code) return onError('Enter the code you were given.');
    check.mutate(
      { code, ticketId },
      {
        onSuccess: r => {
          if (!r.ok) return onError(r.error ?? 'That code isn’t valid.');
          onApplied(r);
          setValue('');
        },
        onError: err => onError(apiError(err).message),
      },
    );
  };

  if (promo) {
    const names = (promo.appliesTo ?? []).map(id => tickets.find(t => t.id === id)?.name).filter((n): n is string => !!n);
    const what = promo.unlocked.length
      ? `Unlocked ${listNames(promo.unlocked.map(u => u.name))}${promo.discountPercent > 0 ? ` at ${promo.discountPercent}% off` : ''}`
      : `${promo.discountPercent}% off ${promo.appliesTo === null ? 'any ticket' : listNames(names) || 'selected tickets'}`;
    return (
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-5 flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3"
        role="status"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-on-accent">
          <Check size={14} weight="bold" />
        </span>
        <div className="min-w-0 flex-1 text-ui text-ink">
          <span className="font-mono font-semibold">{promo.code}</span>
          <span className="text-ink-2"> · {what}</span>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Remove code" onClick={onClear}>
          <X size={16} />
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="mt-5">
      {!open && !error ? (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 text-ui font-semibold text-ink-2 transition-colors hover:text-ink">
          <Tag size={16} />
          Have a code?
        </button>
      ) : (
        <motion.form
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.3, ease: easeOutExpo }}
          onSubmit={apply}
          className="overflow-hidden"
        >
          <label htmlFor="promo-code" className="text-meta font-semibold text-ink-2">
            Promo code
          </label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id="promo-code"
              autoFocus
              value={value}
              onChange={e => {
                setValue(e.target.value.toUpperCase());
                onError(null);
              }}
              invalid={!!error}
              placeholder="FRIENDS15"
              autoComplete="off"
              spellCheck={false}
              className="max-w-[260px] font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal"
            />
            <Button type="submit" variant="secondary" className="h-10" loading={check.isPending}>
              Apply
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-1.5 flex animate-pop-in items-center gap-1.5 text-meta text-danger">
              <WarningCircle size={14} />
              {error}
            </p>
          )}
        </motion.form>
      )}
    </div>
  );
}

function MobileTotal({ ticket, promo }: { ticket: SiteTicket | null; promo: Promo | null }) {
  if (!ticket) return null;
  const total = ticket.state === 'Sold out' ? 0 : priceAfter(ticket.price, promo?.discountPercent ?? 0);
  return (
    <div className="mt-8 flex items-baseline justify-between border-t border-line pt-4 lg:hidden">
      <span className="text-ui text-ink-2">{ticket.state === 'Sold out' ? 'Waitlist · nothing due now' : `${ticket.name} · total`}</span>
      <span className="tabular font-display text-[22px] font-semibold text-ink">{fmtMoney(total, { free: true })}</span>
    </div>
  );
}

function Summary({ ticket, promo, applies, loading }: { ticket: SiteTicket | null; promo: Promo | null; applies: boolean; loading: boolean }) {
  const waitlist = ticket?.state === 'Sold out';
  const pct = applies && promo ? promo.discountPercent : 0;
  const total = ticket ? priceAfter(ticket.price, pct) : 0;
  const discount = ticket ? ticket.price - total : 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="p-6">
        <div className="text-micro uppercase text-ink-3">Order summary</div>
        {loading ? (
          <div className="mt-5 flex flex-col gap-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="mt-4 h-8 w-1/2" />
          </div>
        ) : !ticket ? (
          <p className="mt-4 text-ui text-ink-2">Choose a ticket to see your total.</p>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={`${ticket.id}-${pct}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: easeOutExpo }}>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-display text-title font-semibold text-ink">{ticket.name}</div>
                  <div className="text-meta text-ink-3">{waitlist ? 'Waitlist' : '1 ticket'}</div>
                </div>
                <div className="tabular text-ui font-semibold text-ink">{fmtMoney(ticket.price, { free: true })}</div>
              </div>
              {discount > 0 && !waitlist && (
                <div className="mt-3 flex items-center justify-between gap-4 text-ui text-success">
                  <span className="flex items-center gap-1.5">
                    <Tag size={14} />
                    <span className="font-mono font-semibold">{promo?.code}</span> · {pct}% off
                  </span>
                  <span className="tabular font-semibold">−{fmtMoney(discount)}</span>
                </div>
              )}
              {promo && !applies && (
                <p className="mt-3 text-meta text-ink-3">
                  <span className="font-mono">{promo.code}</span> doesn’t apply to {ticket.name}.
                </p>
              )}
              <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-5">
                <span className="text-ui font-semibold text-ink">{waitlist ? 'Due now' : 'Total'}</span>
                <span className="tabular font-display text-display-sm font-semibold text-ink">{fmtMoney(waitlist ? 0 : total, { free: true })}</span>
              </div>
              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-sunken px-4 py-3 text-meta text-ink-2">
                <Info size={16} className="mt-px shrink-0 text-ink-3" />
                <span>
                  {waitlist
                    ? `${ticket.name} is sold out. Join the waitlist and we’ll email you the moment a seat opens. Nothing to pay unless you get one.`
                    : total > 0
                      ? 'You won’t be charged now: we’ll email payment details.'
                      : 'Nothing to pay. Your ticket arrives by email.'}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
      <div className="flex items-center gap-3 border-t border-line bg-paper/60 px-6 py-4">
        <EventMark size="sm" />
        <div className="min-w-0 text-meta">
          <div className="truncate font-semibold text-ink">{EVENT.name}</div>
          <div className="truncate text-ink-3">
            {eventDateRange()} · {EVENT.venue.name}
          </div>
        </div>
      </div>
    </div>
  );
}
