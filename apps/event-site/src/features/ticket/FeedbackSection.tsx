import { Check, Star } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { EVENT } from '@project/shared/event';
import { firstName } from '@project/shared/format';
import { Button, Field, Textarea, cn, easeOutExpo, springSnappy } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { apiError } from '../../lib/errors';
import { useSubmitFeedback, type TicketView } from './queries';

const RATING_WORDS = ['', 'Not for me', 'It was fine', 'Good', 'Great', 'Loved it'];

export function FeedbackSection({ ticket }: { ticket: TicketView }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [comments, setComments] = useState('');
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [already, setAlready] = useState(false);
  const submit = useSubmitFeedback(ticket.code);
  const done = ticket.feedbackSubmitted || submit.isSuccess || already;

  const ratingError = tried && rating === 0 ? 'Choose a rating from one to five stars.' : null;
  const scoreError = tried && score === null ? 'Pick a number from 0 to 10.' : null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    if (!rating || score === null) return;
    submit.mutate(
      { rating, recommendScore: score, comments: comments.trim() || undefined },
      {
        onError: err => {
          const e = apiError(err);
          if (e.code === 'CONFLICT') setAlready(true);
          else setError(e.message);
        },
      },
    );
  };

  const shownRating = hover || rating;

  return (
    <section id="feedback" aria-labelledby="feedback-title" className="print-hide mt-16 scroll-mt-24 rounded-3xl border border-line bg-card">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOutExpo }}
            className="flex flex-col items-start gap-4 p-8 sm:p-12"
          >
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...springSnappy, delay: 0.1 }}
              className="grid size-12 place-items-center rounded-full bg-success text-on-accent"
            >
              <Check size={22} weight="bold" />
            </motion.span>
            <h2 id="feedback-title" className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[40px]">
              Thank you, <Serif>{firstName(ticket.fullName)}.</Serif>
            </h2>
            <p className="max-w-xl text-body text-ink-2">
              Every response is read by the team, and the next {EVENT.shortName} will be better for it. If there’s more to say, write to{' '}
              <a href={`mailto:${EVENT.organizer.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">
                {EVENT.organizer.email}
              </a>
              .
            </p>
          </motion.div>
        ) : (
          <motion.form key="form" noValidate onSubmit={onSubmit} exit={{ opacity: 0 }} className="p-6 sm:p-10">
            <div className="text-micro uppercase text-ink-3">Feedback</div>
            <h2 id="feedback-title" className="mt-3 font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[40px]">
              How was <Serif>{EVENT.shortName}?</Serif>
            </h2>
            <p className="mt-2 max-w-xl text-body text-ink-2">Two quick questions and room for anything else. It takes a minute.</p>

            <fieldset disabled={submit.isPending} className="mt-8 flex flex-col gap-8">
              <div>
                <p id="rating-label" className="text-ui font-semibold text-ink">Overall, how was it?</p>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div role="radiogroup" aria-labelledby="rating-label" className="flex" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map(n => {
                      const on = n <= shownRating;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={rating === n}
                          aria-label={`${n} star${n === 1 ? '' : 's'}: ${RATING_WORDS[n]}`}
                          onClick={() => setRating(n)}
                          onMouseEnter={() => setHover(n)}
                          className="grid size-11 place-items-center rounded-md transition-transform active:scale-90"
                        >
                          <motion.span animate={{ scale: rating === n ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.3 }}>
                            <Star size={30} weight={on ? 'fill' : 'regular'} className={cn('transition-colors', on ? 'text-warning' : 'text-line-strong')} />
                          </motion.span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="min-w-[90px] text-ui text-ink-2" aria-live="polite">
                    {RATING_WORDS[shownRating]}
                  </span>
                </div>
                {ratingError && <p className="mt-2 animate-pop-in text-meta text-danger">{ratingError}</p>}
              </div>

              <div>
                <p id="score-label" className="text-ui font-semibold text-ink">How likely are you to recommend it to a colleague?</p>
                <div role="radiogroup" aria-labelledby="score-label" className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-11">
                  {Array.from({ length: 11 }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={score === n}
                      onClick={() => setScore(n)}
                      className={cn(
                        'relative h-11 rounded-full border text-ui font-semibold tabular-nums transition-colors',
                        score === n ? 'border-ink text-paper' : 'border-line-strong text-ink-2 hover:border-control hover:text-ink',
                      )}
                    >
                      {score === n && <motion.span layoutId="score-pill" transition={springSnappy} className="absolute inset-0 rounded-full bg-ink" />}
                      <span className="relative">{n}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-meta text-ink-3">
                  <span>Not likely</span>
                  <span>Very likely</span>
                </div>
                {scoreError && <p className="mt-2 animate-pop-in text-meta text-danger">{scoreError}</p>}
              </div>

              <Field label="Anything else?" optional hint="What should we keep, change or drop next time?">
                {id => <Textarea id={id} rows={4} value={comments} onChange={e => setComments(e.target.value)} maxLength={4000} />}
              </Field>
            </fieldset>

            {error && (
              <p role="alert" className="mt-4 animate-pop-in text-ui text-danger">
                {error}
              </p>
            )}
            <div className="mt-8">
              <Button type="submit" variant="primary" size="lg" loading={submit.isPending}>
                Send feedback
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}
