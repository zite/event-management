import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { pct, plural } from '@project/shared/format';
import { cn } from '@project/shared/ui';
import { UNTAGGED } from './queries';

function Tip({ title, line }: { title: string; line: string }) {
  return (
    <div className="rounded-md bg-ink px-3 py-2 text-meta text-paper shadow-pop">
      <div className="font-semibold">{title}</div>
      <div className="tabular mt-0.5 text-line-strong">{line}</div>
    </div>
  );
}

/** One series (how many gave each star rating), so no legend: the card title names it. */
export function RatingChart({ data, total }: { data: { rating: number; count: number }[]; total: number }) {
  const RatingTip = ({ active, payload }: TooltipProps<number, string>) => {
    const p = payload?.[0]?.payload as { rating: number; count: number } | undefined;
    if (!active || !p) return null;
    return <Tip title={`${p.rating} ${p.rating === 1 ? 'star' : 'stars'}`} line={`${plural(p.count, 'response')} · ${pct(p.count, total)}%`} />;
  };
  return (
    <div className="h-full min-h-[220px] w-full flex-1 text-ink">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 8 }} barCategoryGap="28%">
          <XAxis
            dataKey="rating"
            tickLine={false}
            axisLine={{ className: 'stroke-line' } as never}
            tickFormatter={v => `${v} ★`}
            tick={{ fontSize: 12 }}
            className="[&_line]:stroke-line [&_text]:fill-ink-3"
            dy={6}
          />
          <YAxis hide allowDecimals={false} />
          <Tooltip content={<RatingTip />} cursor={false} isAnimationActive={false} />
          <Bar
            dataKey="count"
            fill="currentColor"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            className="[&_.recharts-rectangle:hover]:fill-ink-2 [&_.recharts-rectangle]:transition-colors"
            animationDuration={700}
          >
            <LabelList dataKey="count" position="top" offset={8} className="fill-ink-2 text-[12px] font-semibold tabular" formatter={(v: number) => (v > 0 ? v : '')} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const BAND = 36;

/** Themes the AI tagged, most common first. Untagged rows sit last in a neutral tone because they aren't a theme. */
export function ThemesChart({
  data,
  total,
  active,
  onSelect,
}: {
  data: { theme: string; count: number }[];
  total: number;
  active: string | null;
  onSelect: (theme: string) => void;
}) {
  const ThemeTip = ({ active: on, payload }: TooltipProps<number, string>) => {
    const p = payload?.[0]?.payload as { theme: string; count: number } | undefined;
    if (!on || !p) return null;
    return <Tip title={p.theme} line={`${plural(p.count, 'response')} · ${pct(p.count, total)}% · click to filter`} />;
  };
  return (
    <div className="w-full text-ink" style={{ height: data.length * BAND + 8 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 0 }} barCategoryGap={10}>
          <XAxis type="number" hide domain={[0, 'dataMax']} allowDecimals={false} />
          <YAxis type="category" dataKey="theme" width={112} tickLine={false} axisLine={false} tick={{ fontSize: 13 }} className="[&_text]:fill-ink-2" />
          <Tooltip content={<ThemeTip />} cursor={false} isAnimationActive={false} />
          <Bar
            dataKey="count"
            barSize={12}
            radius={[0, 4, 4, 0]}
            animationDuration={700}
            onClick={(d: { theme?: string }) => d?.theme && onSelect(d.theme)}
            className="cursor-pointer [&_.recharts-rectangle]:transition-[fill,opacity]"
          >
            {data.map(d => (
              <Cell
                key={d.theme}
                fill="currentColor"
                className={cn(
                  d.theme === UNTAGGED && 'fill-control',
                  active && active !== d.theme && 'opacity-35',
                  'hover:opacity-80',
                )}
              />
            ))}
            <LabelList dataKey="count" position="right" offset={8} className="fill-ink-2 text-[12px] font-semibold tabular" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
