import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { fmtCalendarDate, fmtNumber } from '@project/shared/format';

type Point = { day: string; count: number; cumulative: number };

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  const p = payload?.[0]?.payload as Point | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-md bg-ink px-3 py-2 text-meta text-paper shadow-pop">
      <div className="font-semibold">{fmtCalendarDate(p.day, { year: true })}</div>
      <div className="tabular mt-0.5 opacity-90">
        {fmtNumber(p.cumulative)} registered{p.count > 0 ? ` · +${p.count}` : ''}
      </div>
    </div>
  );
}

/**
 * Cumulative registrations, one series, so no legend: the card title names it.
 * Colours come through currentColor because SVG attributes can't read CSS variables.
 */
export function RegistrationsChart({ data }: { data: Point[] }) {
  return (
    <div className="h-full min-h-[240px] w-full flex-1 text-accent">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} className="[&_line]:stroke-line" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={48}
            tickFormatter={d => fmtCalendarDate(d)}
            tick={{ fontSize: 12, fill: 'currentColor' }}
            className="text-ink-3 [&_text]:fill-ink-3"
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={44}
            tick={{ fontSize: 12 }}
            className="[&_text]:fill-ink-3"
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'currentColor', strokeOpacity: 0.35, strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="cumulative"
            stroke="currentColor"
            strokeWidth={2}
            fill="url(#regFill)"
            activeDot={{ r: 5, strokeWidth: 2, stroke: 'rgb(255 253 249)', fill: 'currentColor' }}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
