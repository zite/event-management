import { ChatCircleText, ChatsCircle, Star } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { EVENT } from '@project/shared/event';
import { fmtDateTime, fmtNumber, fmtRelative, plural } from '@project/shared/format';
import {
  AnimatedNumber,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
  StatStrip,
  Tooltip,
  easeOutExpo,
  pageEnter,
} from '@project/shared/ui';
import { setQuery, useRoute } from '../../lib/router';
import { FeedbackRequestDialog } from '../messages/BroadcastDialogs';
import { AskedPreview } from './AskedPreview';
import { RatingChart, ThemesChart } from './FeedbackCharts';
import { UNTAGGED, useFeedback, type FeedbackData } from './queries';
import { Stars } from './Stars';

function FeedbackSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Loading feedback">
      <StatStrip
        loading
        stats={[
          { label: 'Responses', value: '' },
          { label: 'Average rating', value: '' },
          { label: 'Net promoter score', value: '' },
          { label: 'Response rate', value: '' },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-6 h-[200px] w-full" />
        </Card>
        <Card className="p-6 lg:col-span-7">
          <Skeleton className="h-5 w-32" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-4" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function EmptyFeedback({ onRequest, data }: { onRequest: () => void; data: FeedbackData }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="flex flex-col justify-center lg:col-span-7">
        <EmptyState
          icon={ChatsCircle}
          title="Feedback opens after the event"
          description={
            <>
              Attendees rate {EVENT.name} from their ticket page once it’s over. Ask them when the doors close, and every response lands here with its rating
              and the theme it’s about.
            </>
          }
          action={
            <div className="flex flex-col items-center gap-3">
              <Button variant="primary" icon={<ChatCircleText size={18} />} onClick={onRequest}>
                Request feedback
              </Button>
              <span className="text-meta text-ink-3">
                Goes to {plural(data.totals.responseBase, data.totals.responseBaseLabel === 'checked in' ? 'checked-in attendee' : 'confirmed attendee')}
              </span>
            </div>
          }
          className="px-6"
        />
      </Card>
      <div className="lg:col-span-5">
        <AskedPreview />
      </div>
    </div>
  );
}

function npsLabel(n: number) {
  return n > 0 ? `+${Math.round(n)}` : `${Math.round(n)}`.replace('-', '−');
}

function Populated({ data }: { data: FeedbackData }) {
  const route = useRoute();
  const theme = route.query.get('theme');
  const rating = Number(route.query.get('rating') ?? '') || null;
  const { totals } = data;

  const comments = useMemo(
    () =>
      data.rows.filter(r => {
        const t = r.theme ?? UNTAGGED;
        return (!theme || t === theme) && (!rating || r.rating === rating);
      }),
    [data.rows, theme, rating],
  );
  const filtered = !!theme || !!rating;

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: 'Responses',
            value: <AnimatedNumber value={totals.responses} />,
            hint: `from ${fmtNumber(totals.responseBase)} ${totals.responseBaseLabel}`,
          },
          {
            label: 'Average rating',
            value: totals.averageRating ? (
              <span className="inline-flex items-baseline gap-1.5">
                <AnimatedNumber value={totals.averageRating} format={v => v.toFixed(1)} />
                <Star size={22} weight="fill" className="self-center text-ink" aria-hidden />
                <span className="text-title font-normal text-ink-3">out of 5</span>
              </span>
            ) : (
              <span className="text-ink-3">—</span>
            ),
            hint: plural(totals.rated, 'rating'),
          },
          {
            label: 'Net promoter score',
            value: totals.nps === null ? <span className="text-ink-3">—</span> : <AnimatedNumber value={totals.nps} format={npsLabel} />,
            tone: totals.nps !== null && totals.nps < 0 ? 'danger' : 'default',
            hint: totals.scored ? `${plural(totals.promoters, 'promoter')} · ${plural(totals.detractors, 'detractor')}` : 'No one has scored it yet',
          },
          {
            label: 'Response rate',
            value:
              totals.responseRate === null ? (
                <span className="text-ink-3">—</span>
              ) : (
                <span>
                  <AnimatedNumber value={totals.responseRate} />
                  <span className="text-ink-3">%</span>
                </span>
              ),
            hint: `of ${fmtNumber(totals.responseBase)} ${totals.responseBaseLabel}`,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="flex flex-col lg:col-span-5">
          <CardHeader title="Ratings" description="How attendees rated the event overall" />
          <div className="flex min-h-[220px] flex-1 flex-col px-3 pb-5 pt-4 sm:px-4">
            <RatingChart data={totals.ratingCounts} total={totals.rated} />
          </div>
        </Card>
        <Card className="lg:col-span-7">
          <CardHeader
            title="Themes"
            description="What each response is mostly about, tagged by AI as it arrives"
            action={
              theme ? (
                <Button variant="ghost" size="sm" onClick={() => setQuery({ theme: null })}>
                  Show all
                </Button>
              ) : undefined
            }
          />
          <div className="px-3 pb-5 pt-4 sm:px-4">
            <ThemesChart data={totals.themes} total={totals.responses} active={theme} onSelect={t => setQuery({ theme: t === theme ? null : t })} />
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-4 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            <h2 className="text-title text-ink">Comments</h2>
            <p className="mt-0.5 text-meta text-ink-3">{filtered ? `${comments.length} of ${plural(data.rows.length, 'response')}` : `${plural(data.rows.length, 'response')} · newest first`}</p>
          </div>
          <div className="flex gap-2">
            <label className="w-full sm:w-[170px]">
              <span className="sr-only">Theme</span>
              <Select value={theme ?? ''} onChange={e => setQuery({ theme: e.target.value || null })} className="h-9 text-ui">
                <option value="">All themes</option>
                {totals.themes.map(t => (
                  <option key={t.theme} value={t.theme}>
                    {t.theme}
                  </option>
                ))}
              </Select>
            </label>
            <label className="w-full sm:w-[150px]">
              <span className="sr-only">Rating</span>
              <Select value={rating ? String(rating) : ''} onChange={e => setQuery({ rating: e.target.value || null })} className="h-9 text-ui">
                <option value="">Any rating</option>
                {[5, 4, 3, 2, 1].map(r => (
                  <option key={r} value={r}>
                    {r} {r === 1 ? 'star' : 'stars'}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </div>
        {comments.length === 0 ? (
          <EmptyState
            compact
            icon={ChatCircleText}
            title="No responses match"
            description="Try another theme or rating."
            action={
              <Button size="sm" onClick={() => setQuery({ theme: null, rating: null })}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            <AnimatePresence initial={false} mode="popLayout">
              {comments.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: easeOutExpo, delay: Math.min(i, 8) * 0.03 }}
                  className="flex flex-col gap-2 px-5 py-4 sm:px-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <Stars value={r.rating} />
                      {r.recommendScore !== null && <span className="tabular text-meta text-ink-3">Recommend {r.recommendScore}/10</span>}
                    </span>
                    <Tooltip content={fmtDateTime(r.createdAt)}>
                      <span className="tabular shrink-0 text-meta text-ink-3">{fmtRelative(r.createdAt)}</span>
                    </Tooltip>
                  </div>
                  {r.comments ? (
                    <p className="max-w-3xl text-pretty text-body text-ink">{r.comments}</p>
                  ) : (
                    <p className="text-body text-ink-3">Rated without a comment.</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-ink-3">
                    <span className="font-semibold text-ink-2">{r.attendeeName ?? 'Anonymous attendee'}</span>
                    {r.ticketName && (
                      <>
                        <span aria-hidden>·</span>
                        <span>{r.ticketName}</span>
                      </>
                    )}
                    {r.sessionTitle && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="truncate">on “{r.sessionTitle}”</span>
                      </>
                    )}
                    <Badge className="ml-1">{r.theme ?? UNTAGGED}</Badge>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Card>
    </div>
  );
}

export function FeedbackPage() {
  const q = useFeedback();
  const [requestOpen, setRequestOpen] = useState(false);
  const hasRows = !!q.data?.rows.length;

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show" className="pb-16">
      <PageHeader
        title="Feedback"
        description={`What attendees thought of ${EVENT.name}`}
        actions={
          hasRows ? (
            <Button variant="secondary" icon={<ChatCircleText size={18} />} onClick={() => setRequestOpen(true)}>
              Request feedback
            </Button>
          ) : undefined
        }
      />
      {q.isPending ? (
        <FeedbackSkeleton />
      ) : q.isError || !q.data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : hasRows ? (
        <Populated data={q.data} />
      ) : (
        <EmptyFeedback data={q.data} onRequest={() => setRequestOpen(true)} />
      )}
      <FeedbackRequestDialog open={requestOpen} onOpenChange={setRequestOpen} />
    </motion.div>
  );
}
