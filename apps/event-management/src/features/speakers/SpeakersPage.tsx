import { MagnifyingGlass, Microphone, Plus, SealCheck } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { plural } from '@project/shared/format';
import { Button, Card, EmptyState, ErrorState, PageHeader, SearchInput, Segmented, Skeleton, Switch, Tooltip, listStagger, pageEnter } from '@project/shared/ui';
import { navigate, setQuery, useRoute } from '../../lib/router';
import { useSpeakers, type Speaker } from './queries';
import { SpeakerCard, SpeakerRow } from './SpeakerCard';
import { SpeakerSheet } from './SpeakerSheet';

type Filter = 'all' | Speaker['status'];

const owesDetails = (s: Speaker) => s.status === 'Confirmed' && s.missing.length > 0;

function GridSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy aria-label="Loading speakers">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i} className="overflow-hidden rounded-lg border border-line bg-card">
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-3 p-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-52" />
            <div className="flex justify-between">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SpeakersPage() {
  const route = useRoute();
  const q = useSpeakers();
  const speakers = q.data ?? [];
  const [search, setSearch] = useState('');
  const statusParam = route.query.get('status');
  const filter: Filter = statusParam === 'Confirmed' || statusParam === 'Invited' || statusParam === 'Declined' ? statusParam : 'all';
  const incomplete = route.query.get('view') === 'incomplete';
  const openId = route.segments[1] ?? null;

  const counts = useMemo(
    () => ({
      Confirmed: speakers.filter(s => s.status === 'Confirmed').length,
      Invited: speakers.filter(s => s.status === 'Invited').length,
      Declined: speakers.filter(s => s.status === 'Declined').length,
      incomplete: speakers.filter(owesDetails).length,
    }),
    [speakers],
  );

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return speakers.filter(
      s =>
        (filter === 'all' || s.status === filter) &&
        (!incomplete || owesDetails(s)) &&
        (!term || `${s.fullName} ${s.company} ${s.jobTitle}`.toLowerCase().includes(term)),
    );
  }, [speakers, filter, incomplete, search]);

  const close = () => navigate(`/speakers${route.query.toString() ? `?${route.query.toString()}` : ''}`);
  const open = (id: string) => navigate(`/speakers/${id}${route.query.toString() ? `?${route.query.toString()}` : ''}`);
  const anyFilter = filter !== 'all' || incomplete || !!search.trim();

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <PageHeader
        title="Speakers"
        description={
          q.data ? (
            <span className="tabular">
              {counts.Confirmed} confirmed · {counts.Invited} invited · {counts.Declined} declined
            </span>
          ) : (
            <Skeleton className="mt-1 h-4 w-56" />
          )
        }
        actions={
          <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={() => open('new')} disabled={!q.data}>
            Add speaker
          </Button>
        }
      />

      {q.isPending ? (
        <GridSkeleton />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : speakers.length === 0 ? (
        <Card>
          <EmptyState
            icon={Microphone}
            title="No speakers yet"
            description="Add the people giving talks and workshops. Each one gets a portal for their bio, travel and slides."
            action={
              <Button variant="primary" icon={<Plus size={16} weight="bold" />} onClick={() => open('new')}>
                Add speaker
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 pb-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <Segmented
                value={filter}
                onChange={v => setQuery({ status: v === 'all' ? null : v })}
                options={[
                  { value: 'all', label: 'All', count: speakers.length },
                  { value: 'Confirmed', label: 'Confirmed', count: counts.Confirmed },
                  { value: 'Invited', label: 'Invited', count: counts.Invited },
                  { value: 'Declined', label: 'Declined', count: counts.Declined },
                ]}
              />
              <Tooltip content="Confirmed speakers who still owe a headshot, bio, job title, travel or slides">
                <label className="flex h-9 cursor-pointer items-center gap-2.5 text-ui font-semibold text-ink-2">
                  <Switch checked={incomplete} onCheckedChange={v => setQuery({ view: v ? 'incomplete' : null })} label="Missing details" />
                  Missing details
                  <span className="tabular rounded-full bg-sunken px-1.5 text-meta font-semibold text-ink-2">{counts.incomplete}</span>
                </label>
              </Tooltip>
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Search speakers" className="md:w-64" />
          </div>

          {shown.length === 0 ? (
            <Card>
              {incomplete && !search.trim() ? (
                <EmptyState compact icon={SealCheck} title="Nobody owes us anything" description="Every confirmed speaker has sent their headshot, bio, travel and slides." />
              ) : (
                <EmptyState
                  compact
                  icon={MagnifyingGlass}
                  title="No speakers match"
                  description={search.trim() ? `Nobody matches “${search.trim()}” with these filters.` : 'Try another filter.'}
                  action={
                    anyFilter ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSearch('');
                          setQuery({ status: null, view: null });
                        }}
                      >
                        Show everyone
                      </Button>
                    ) : undefined
                  }
                />
              )}
            </Card>
          ) : shown.length <= 2 ? (
            <Card className="overflow-hidden">
              <motion.ul key={`${filter}-${incomplete}`} variants={listStagger} initial="hidden" animate="show" className="divide-y divide-line">
                {shown.map(s => (
                  <SpeakerRow key={s.id} s={s} />
                ))}
              </motion.ul>
            </Card>
          ) : (
            <motion.ul key={`${filter}-${incomplete}`} variants={listStagger} initial="hidden" animate="show" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence initial={false}>
                {shown.map(s => (
                  <SpeakerCard key={s.id} s={s} />
                ))}
              </AnimatePresence>
            </motion.ul>
          )}

          {shown.length > 0 && anyFilter && (
            <p className="tabular mt-4 text-meta text-ink-3">
              Showing {shown.length} of {plural(speakers.length, 'speaker')}
            </p>
          )}
        </>
      )}

      {q.data && <SpeakerSheet open={!!openId} id={openId} speaker={speakers.find(s => s.id === openId) ?? null} onClose={close} />}
    </motion.div>
  );
}
