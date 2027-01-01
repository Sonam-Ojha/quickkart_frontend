import { useState } from 'react';
import { cn, indiaDay } from '../../lib/utils';

export interface DateRange { from: string; to: string }

const PERIODS: Record<string, () => DateRange> = {
  'Today':        () => ({ from: indiaDay(),   to: indiaDay() }),
  'Yesterday':    () => ({ from: indiaDay(1),  to: indiaDay(1) }),
  'Last 7 days':  () => ({ from: indiaDay(6),  to: indiaDay() }),
  'Last 30 days': () => ({ from: indiaDay(29), to: indiaDay() }),
  'This month':   () => ({ from: `${indiaDay().slice(0, 8)}01`, to: indiaDay() }),
};
const ALL = 'All dates';

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

/** The chosen dates, for a page and its DateFilter. Starts on `initial`, or on all dates without one. */
export function useDateRange(initial?: 'Today') {
  const [period, setPeriod] = useState<string>(initial ?? ALL);
  const [custom, setCustom] = useState<DateRange>();
  // Worked out on every refresh, so "Today" moves on at midnight.
  const range = period === ALL ? undefined : PERIODS[period]?.() ?? custom;

  return {
    range,
    period,
    choices: initial ? Object.keys(PERIODS) : [ALL, ...Object.keys(PERIODS)],
    setPeriod,
    setDate: (key: keyof DateRange, value: string) => {
      if (!value) return;
      const next = { ...(range ?? { from: value, to: value }), [key]: value };
      // Keep the two dates in order instead of showing an error.
      if (next.from > next.to) next[key === 'from' ? 'to' : 'from'] = value;
      setPeriod(''); setCustom(next);
    },
    /** For the filter button, e.g. "Yesterday" or "01 Jan – 05 Jan". Empty for all dates. */
    label: !range ? '' : period || (range.from === range.to ? shortDate(range.from) : `${shortDate(range.from)} – ${shortDate(range.to)}`),
  };
}

/** Period buttons and From / To, for inside a FilterPanel. */
export function DateFilter({ dates }: { dates: ReturnType<typeof useDateRange> }) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {dates.choices.map(p => (
          <button key={p} type="button" aria-pressed={dates.period === p} onClick={() => dates.setPeriod(p)} className={cn('chip', dates.period === p && 'chip-on')}>{p}</button>
        ))}
      </div>
      {(['from', 'to'] as const).map(key => (
        <label key={key} className="text-sm font-medium text-slate-700">
          {key === 'from' ? 'From' : 'To'}
          <input type="date" className="field mt-1" value={dates.range?.[key] ?? ''} max={indiaDay()} onChange={e => dates.setDate(key, e.target.value)} />
        </label>
      ))}
    </>
  );
}
