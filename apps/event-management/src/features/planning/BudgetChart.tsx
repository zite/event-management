import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { fmtMoney, fmtMoneyCompact } from '@project/shared/format';
import { cn } from '@project/shared/ui';

type Row = { category: string; planned: number; actual: number };

/** Planned is the quiet reference, actual is ink. Both keys appear in the legend above the chart. */
export const SERIES = [
  { key: 'planned', label: 'Planned', swatch: 'bg-control' },
  { key: 'actual', label: 'Spent or committed', swatch: 'bg-ink' },
] as const;

export function BudgetLegend({ className }: { className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-ink-2', className)} aria-label="Legend">
      {SERIES.map(s => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className={cn('h-2.5 w-3.5 rounded-[3px]', s.swatch)} aria-hidden />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function BudgetTooltip({ active, payload }: TooltipProps<number, string>) {
  const row = payload?.[0]?.payload as Row | undefined;
  const hovered = payload?.[0]?.dataKey;
  if (!active || !row) return null;
  const diff = row.actual - row.planned;
  return (
    <div className="min-w-[200px] rounded-md bg-ink px-3 py-2.5 text-meta text-paper shadow-pop">
      <div className="mb-1.5 font-semibold">{row.category}</div>
      {SERIES.map(s => (
        <div key={s.key} className={cn('flex items-center justify-between gap-4', hovered !== s.key && 'text-line-strong')}>
          <span className="flex items-center gap-2">
            <span className={cn('h-0.5 w-3 rounded-full', s.key === 'planned' ? 'bg-control' : 'bg-paper')} aria-hidden />
            {s.label}
          </span>
          <span className="tabular font-semibold">{fmtMoney(row[s.key])}</span>
        </div>
      ))}
      <div className="mt-1.5 border-t border-paper/15 pt-1.5 text-line-strong">
        {diff > 0 ? `${fmtMoney(diff)} over plan` : diff < 0 ? `${fmtMoney(-diff)} left to spend` : 'Exactly on plan'}
      </div>
    </div>
  );
}

const BAND = 46;

/**
 * Planned against actual per category, as horizontal grouped bars. Values sit
 * at each bar's tip, so the hover tooltip only adds the difference.
 */
export function BudgetChart({ data }: { data: Row[] }) {
  return (
    <div className="w-full" style={{ height: data.length * BAND + 12 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }} barGap={2} barCategoryGap={10}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="category"
            width={124}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 13 }}
            className="[&_text]:fill-ink-2"
          />
          <Tooltip content={<BudgetTooltip />} cursor={false} shared={false} isAnimationActive={false} />
          <Bar
            dataKey="planned"
            barSize={12}
            radius={[0, 4, 4, 0]}
            className="[&_.recharts-rectangle:hover]:fill-ink-3 [&_.recharts-rectangle]:fill-control [&_.recharts-rectangle]:transition-colors"
            animationDuration={700}
          >
            <LabelList dataKey="planned" position="right" offset={8} formatter={(v: number) => fmtMoneyCompact(v)} className="fill-ink-3 text-[12px] tabular" />
          </Bar>
          <Bar
            dataKey="actual"
            barSize={12}
            radius={[0, 4, 4, 0]}
            className="[&_.recharts-rectangle:hover]:fill-ink-2 [&_.recharts-rectangle]:fill-ink [&_.recharts-rectangle]:transition-colors"
            animationDuration={700}
            animationBegin={120}
          >
            <LabelList
              dataKey="actual"
              position="right"
              offset={8}
              formatter={(v: number) => (v > 0 ? fmtMoneyCompact(v) : '')}
              className="fill-ink-2 text-[12px] font-semibold tabular"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
