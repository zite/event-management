import { DownloadSimple, FunnelSimple, UserPlus, UsersThree } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useDebouncedCallback } from 'use-debounce';
import { fmtNumber, plural } from '@project/shared/format';
import { Button, EmptyState, ErrorState, PageHeader, SearchInput, Segmented, Select, Skeleton, SkeletonRows, pageEnter, table } from '@project/shared/ui';
import { navigate, setQuery, useRoute } from '../../lib/router';
import { errorText } from './apiError';
import { AddAttendeeDialog } from './AddAttendeeDialog';
import { AttendeeSheet } from './AttendeeSheet';
import { AttendeeTable } from './AttendeeTable';
import { downloadCsv } from './exportCsv';
import { FILTER_PARAMS, hasNarrowingFilters, useFiltersFromRoute } from './filters';
import { fetchAllAttendees, useAttendeeList, type AttendeeList } from './queries';

type StatusTab = 'All' | 'Confirmed' | 'Waitlisted' | 'Cancelled';

function describe(overall: AttendeeList['overall']) {
  const parts = [`${fmtNumber(overall.confirmed)} confirmed`];
  if (overall.waitlisted) parts.push(`${fmtNumber(overall.waitlisted)} waitlisted`);
  if (overall.cancelled) parts.push(`${fmtNumber(overall.cancelled)} cancelled`);
  return parts.join(' · ');
}

function useSearchBox(value: string) {
  const [text, setText] = useState(value);
  const push = useDebouncedCallback((v: string) => setQuery({ q: v.trim() || null }), 250);
  // Follow the URL when it changes from outside (Clear filters, back button).
  useEffect(() => {
    if (value !== text.trim()) setText(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return {
    text,
    onChange: (v: string) => {
      setText(v);
      push(v);
    },
  };
}

function TableSkeleton() {
  return (
    <div className={table.wrap}>
      <div className="flex h-10 items-center gap-4 border-b border-line bg-sunken/70 px-5">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="ml-[22%] h-2.5 w-12" />
        <Skeleton className="ml-[8%] h-2.5 w-12" />
      </div>
      <SkeletonRows rows={10} />
    </div>
  );
}

export function AttendeesPage() {
  const route = useRoute();
  const filters = useFiltersFromRoute(route);
  const selectedId = route.segments[0] === 'attendees' ? route.segments[1] : undefined;
  const adding = route.query.get('new') === '1';
  const search = useSearchBox(filters.q ?? '');

  const list = useAttendeeList(filters);
  const first = list.data?.pages[0];
  const rows = useMemo(() => list.data?.pages.flatMap(p => p.rows) ?? [], [list.data]);
  const tickets = first?.tickets ?? [];
  const narrowing = hasNarrowingFilters(filters);

  // Rows already shown don't re-animate when "Show more" appends a page.
  const [settled, setSettled] = useState(0);
  const listKey = JSON.stringify(filters);
  useEffect(() => setSettled(0), [listKey]);
  useEffect(() => {
    if (!list.isFetching && rows.length) {
      const t = setTimeout(() => setSettled(rows.length), 700);
      return () => clearTimeout(t);
    }
  }, [list.isFetching, rows.length]);

  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await fetchAllAttendees(filters);
      if (!all.length) {
        toast('Nothing to export', { description: 'No attendees match these filters.' });
        return;
      }
      downloadCsv(all, filters.status?.toLowerCase());
      toast.success(`Exported ${plural(all.length, 'attendee')}`);
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setExporting(false);
    }
  };

  const queryString = route.query.toString();
  const withQuery = (path: string) => {
    const q = new URLSearchParams(queryString);
    q.delete('new');
    const s = q.toString();
    return `${path}${s ? `?${s}` : ''}`;
  };
  const openAttendee = (id: string) => navigate(withQuery(`/attendees/${id}`));
  const closeSheet = () => navigate(withQuery('/attendees'));

  const statusTab: StatusTab = filters.status ?? 'All';
  const counts = first?.counts;

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show">
      <PageHeader
        title="Attendees"
        description={first ? describe(first.overall) : <span className="skeleton inline-block h-4 w-64 rounded-md align-middle" aria-label="Loading counts" />}
        actions={
          <>
            <Button icon={<DownloadSimple size={18} />} loading={exporting} disabled={!first || first.overall.all === 0} onClick={exportCsv}>
              Export CSV
            </Button>
            <Button variant="primary" icon={<UserPlus size={18} weight="bold" />} onClick={() => setQuery({ new: '1' })}>
              Add attendee
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <Segmented
            value={statusTab}
            onChange={v => setQuery({ status: v === 'All' ? null : v })}
            options={[
              { value: 'All', label: 'All', count: counts?.all },
              { value: 'Confirmed', label: 'Confirmed', count: counts?.confirmed },
              { value: 'Waitlisted', label: 'Waitlisted', count: counts?.waitlisted },
              { value: 'Cancelled', label: 'Cancelled', count: counts?.cancelled },
            ]}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <label className="sr-only" htmlFor="filter-ticket">
            Ticket
          </label>
          <div className="col-span-2 sm:col-span-1">
            <Select id="filter-ticket" className="h-9 text-ui sm:w-[164px]" value={filters.ticketId ?? ''} onChange={e => setQuery({ ticket: e.target.value || null })}>
              <option value="">All tickets</option>
              {tickets.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <label className="sr-only" htmlFor="filter-payment">
            Payment
          </label>
          <Select id="filter-payment" className="h-9 text-ui sm:w-[140px]" value={filters.payment ?? ''} onChange={e => setQuery({ payment: e.target.value || null })}>
            <option value="">Any payment</option>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Free">Free</option>
            <option value="Refunded">Refunded</option>
          </Select>
          <label className="sr-only" htmlFor="filter-checkin">
            Check-in
          </label>
          <Select id="filter-checkin" className="h-9 text-ui sm:w-[150px]" value={filters.checkedIn ?? ''} onChange={e => setQuery({ checkin: e.target.value || null })}>
            <option value="">Any check-in</option>
            <option value="yes">Checked in</option>
            <option value="no">Not checked in</option>
          </Select>
          </div>
          <SearchInput value={search.text} onChange={search.onChange} placeholder="Search name, email or code" className="min-w-0 flex-1 xl:max-w-[340px] xl:ml-auto" />
        </div>
      </div>

      {list.isPending ? (
        <TableSkeleton />
      ) : list.isError ? (
        <div className={table.wrap}>
          <ErrorState error={errorText(list.error)} onRetry={() => list.refetch()} />
        </div>
      ) : first && first.overall.all === 0 ? (
        <div className={table.wrap}>
          <EmptyState
            className="px-5"
            icon={UsersThree}
            title="No attendees yet"
            description="Everyone who registers on the Event Site shows up here. You can also add people yourself, like comps and guests."
            action={
              <Button variant="primary" icon={<UserPlus size={18} weight="bold" />} onClick={() => setQuery({ new: '1' })}>
                Add attendee
              </Button>
            }
          />
        </div>
      ) : rows.length === 0 ? (
        <div className={table.wrap}>
          <EmptyState
            compact
            className="px-5"
            icon={FunnelSimple}
            title="No one matches these filters"
            description={filters.q ? `Nothing for “${filters.q}”. Check the spelling, or search by email or code.` : 'Try a different status, ticket or payment.'}
            action={
              <Button size="sm" onClick={() => setQuery(FILTER_PARAMS)}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <AttendeeTable
            rows={rows}
            filters={filters}
            selectedId={selectedId}
            onOpen={openAttendee}
            hrefFor={id => `#${withQuery(`/attendees/${id}`)}`}
            onSort={(sort, dir) => setQuery({ sort, dir })}
            animateFrom={settled}
          />
          <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-3 px-1">
            <p className="tabular text-meta text-ink-3" aria-live="polite">
              {rows.length >= (first?.total ?? 0)
                ? `Showing all ${fmtNumber(rows.length)}`
                : `Showing ${fmtNumber(rows.length)} of ${fmtNumber(first?.total ?? 0)}`}
              {narrowing && (
                <>
                  {' · '}
                  <button type="button" className="font-semibold text-accent underline-offset-4 hover:underline" onClick={() => setQuery(FILTER_PARAMS)}>
                    Clear filters
                  </button>
                </>
              )}
            </p>
            {list.hasNextPage && (
              <Button size="sm" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
                Show more
              </Button>
            )}
          </div>
        </>
      )}

      <AttendeeSheet id={selectedId} tickets={tickets} onClose={closeSheet} />

      <AddAttendeeDialog
        open={adding}
        onOpenChange={o => !o && setQuery({ new: null })}
        tickets={tickets}
        ticketsLoading={list.isPending}
        onAdded={a => navigate(withQuery(`/attendees/${a.id}`))}
      />
    </motion.div>
  );
}
