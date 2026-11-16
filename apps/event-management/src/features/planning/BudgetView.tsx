import { ArrowDownRight, ArrowUpRight, Plus, Wallet } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { fmtCalendarDate, fmtMoney, fmtMoneyCompact, pct, plural } from '@project/shared/format';
import { AnimatedNumber, Button, Card, CardHeader, EmptyState, ErrorState, Skeleton, StatStrip, StatusBadge, cn, listItem, listStagger, table } from '@project/shared/ui';
import { BudgetChart, BudgetLegend } from './BudgetChart';
import { BudgetDialog } from './BudgetDialog';
import { useBudget, type BudgetLine } from './queries';

function Variance({ line }: { line: Pick<BudgetLine, 'planned' | 'actual' | 'status'> }) {
  const diff = line.actual - line.planned;
  if (line.status === 'Estimated' && line.actual === 0) return <span className="text-ink-3">Not yet spent</span>;
  if (diff === 0) return <span className="text-ink-3">On plan</span>;
  if (diff > 0)
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-danger">
        <ArrowUpRight size={14} weight="bold" aria-hidden />
        <span className="sr-only">Over by</span>
        {fmtMoney(diff)}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-ink-3">
      <ArrowDownRight size={14} aria-hidden />
      <span className="sr-only">Under by</span>
      {fmtMoney(-diff)}
    </span>
  );
}

function BudgetSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Loading budget">
      <StatStrip
        loading
        stats={[
          { label: 'Planned', value: '' },
          { label: 'Spent or committed', value: '' },
          { label: 'Remaining', value: '' },
          { label: 'Lines over plan', value: '' },
        ]}
      />
      <Card className="p-6">
        <Skeleton className="h-5 w-48" />
        <div className="mt-6 flex flex-col gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-3.5 w-24" />
              <div className="flex flex-1 flex-col gap-1">
                <Skeleton className="h-3 rounded-sm" />
                <Skeleton className="h-3 w-2/3 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function BudgetView() {
  const q = useBudget();
  const [editing, setEditing] = useState<BudgetLine | 'new' | null>(null);
  const b = q.data;

  if (q.isPending) return <BudgetSkeleton />;
  if (q.isError || !b) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;

  const { totals } = b;

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          { label: 'Planned', value: <AnimatedNumber value={totals.planned} format={fmtMoneyCompact} />, hint: `${plural(b.items.length, 'budget line')}` },
          {
            label: 'Spent or committed',
            value: <AnimatedNumber value={totals.actual} format={fmtMoneyCompact} />,
            hint: `${pct(totals.actual, totals.planned)}% of plan`,
          },
          {
            label: 'Remaining',
            value: <AnimatedNumber value={totals.remaining} format={v => (v < 0 ? `−${fmtMoneyCompact(-v)}` : fmtMoneyCompact(v))} />,
            tone: totals.remaining < 0 ? 'danger' : 'default',
            hint: totals.remaining < 0 ? 'Over the total plan' : 'Left to commit',
          },
          {
            label: 'Lines over plan',
            value: <AnimatedNumber value={totals.overCount} />,
            tone: totals.overCount > 0 ? 'danger' : 'default',
            hint: totals.overCount > 0 ? `${fmtMoney(totals.overAmount)} over in total` : 'Every line within plan',
          },
        ]}
      />

      {b.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title="No budget lines yet"
            description="Add what the event will cost, line by line: venue, catering, AV, travel. Planned and actual stay side by side."
            action={
              <Button variant="primary" icon={<Plus size={18} weight="bold" />} onClick={() => setEditing('new')}>
                Add line
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="pb-4">
            <CardHeader title="Planned vs actual" description="By category, in US dollars" action={<BudgetLegend className="hidden pt-1 sm:flex" />} />
            <BudgetLegend className="px-5 pt-3 sm:hidden" />
            <div className="px-2 pt-4 sm:px-4">
              <BudgetChart data={b.byCategory} />
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Budget lines"
              description="Click a line to edit it"
              action={
                <Button variant="primary" size="sm" icon={<Plus size={16} weight="bold" />} onClick={() => setEditing('new')}>
                  Add line
                </Button>
              }
            />
            <div className="mt-4 max-h-[680px] overflow-auto border-t border-line">
              <table className={cn(table.table, 'min-w-[860px]')}>
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={cn(table.th, 'bg-sunken')}>Item</th>
                    <th className={cn(table.th, 'bg-sunken')}>Category</th>
                    <th className={cn(table.th, 'bg-sunken')}>Status</th>
                    <th className={cn(table.th, 'bg-sunken')}>Due</th>
                    <th className={cn(table.th, 'bg-sunken text-right')}>Planned</th>
                    <th className={cn(table.th, 'bg-sunken text-right')}>Actual</th>
                    <th className={cn(table.th, 'bg-sunken text-right')}>Variance</th>
                  </tr>
                </thead>
                <motion.tbody variants={listStagger} initial="hidden" animate="show">
                  {b.items.map(line => (
                    <motion.tr key={line.id} variants={listItem} className={cn(table.tr, 'cursor-pointer')} onClick={() => setEditing(line)}>
                      <td className={cn(table.td, 'py-2.5')}>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setEditing(line);
                          }}
                          className="block max-w-[320px] text-left focus-visible:outline-none focus-visible:[&>span:first-child]:underline"
                        >
                          <span className="block truncate font-semibold text-ink">{line.item}</span>
                          {line.vendor && <span className="block truncate text-meta text-ink-3">{line.vendor}</span>}
                        </button>
                      </td>
                      <td className={cn(table.td, 'whitespace-nowrap text-ink-2')}>{line.category ?? '—'}</td>
                      <td className={table.td}>
                        <StatusBadge status={line.status} />
                      </td>
                      <td className={cn(table.td, 'tabular whitespace-nowrap text-ink-2')}>{line.dueDate ? fmtCalendarDate(line.dueDate, { year: true }) : <span className="text-ink-3">—</span>}</td>
                      <td className={cn(table.td, 'tabular whitespace-nowrap text-right')}>{fmtMoney(line.planned)}</td>
                      <td className={cn(table.td, 'tabular whitespace-nowrap text-right', line.actual === 0 && 'text-ink-3')}>{fmtMoney(line.actual)}</td>
                      <td className={cn(table.td, 'tabular whitespace-nowrap text-right')}>
                        <Variance line={line} />
                      </td>
                    </motion.tr>
                  ))}
                </motion.tbody>
                <tfoot className="sticky bottom-0 z-10">
                  <tr className="h-12 border-t border-line-strong bg-sunken">
                    <td className={cn(table.td, 'font-semibold')} colSpan={4}>
                      Total
                    </td>
                    <td className={cn(table.td, 'tabular text-right font-semibold')}>{fmtMoney(totals.planned)}</td>
                    <td className={cn(table.td, 'tabular text-right font-semibold')}>{fmtMoney(totals.actual)}</td>
                    <td className={cn(table.td, 'tabular text-right font-semibold')}>
                      {totals.remaining < 0 ? (
                        <span className="inline-flex items-center gap-1 text-danger">
                          <ArrowUpRight size={14} weight="bold" aria-hidden />
                          {fmtMoney(-totals.remaining)} over
                        </span>
                      ) : (
                        <span className="text-ink-2">{fmtMoney(totals.remaining)} left</span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </>
      )}

      <BudgetDialog line={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
