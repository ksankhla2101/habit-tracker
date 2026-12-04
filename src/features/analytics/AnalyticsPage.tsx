import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../../components/EmptyState';
import { getHabitColorHex } from '../../config/constants';
import { useCurrentDate } from '../../hooks/useCurrentDate';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { buildMonthlyReport, formatPercent, getAvailableMonths } from '../../lib/analytics';
import {
  formatMonthShortName,
  formatMonthTitle,
  getCalendarGridDays,
  getYearMonth,
  isFutureLocalDate,
} from '../../lib/dates';
import { buildCompletionSet, completionKey, isHabitActiveOnDate } from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import type { YearMonthString } from '../../types/models';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function AnalyticsPage() {
  const resolvedTheme = useResolvedTheme();
  const { today } = useCurrentDate();
  const [searchParams, setSearchParams] = useSearchParams();

  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);

  const availableMonths = useMemo(
    () => getAvailableMonths(habits, completions, today),
    [habits, completions, today]
  );

  const currentYm = getYearMonth(today);
  const paramMonth = searchParams.get('month');

  const [selectedMonth, setSelectedMonth] = useState<YearMonthString>(() => {
    if (paramMonth && availableMonths.includes(paramMonth)) {
      return paramMonth;
    }
    return currentYm;
  });

  useEffect(() => {
    if (paramMonth && availableMonths.includes(paramMonth) && paramMonth !== selectedMonth) {
      setSelectedMonth(paramMonth);
    } else if (!availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[availableMonths.length - 1] ?? currentYm);
    }
  }, [paramMonth, availableMonths, selectedMonth, currentYm]);

  const monthIdx = availableMonths.indexOf(selectedMonth);
  const canGoPrev = monthIdx > 0;
  const canGoNext = monthIdx !== -1 && monthIdx < availableMonths.length - 1;

  const selectMonth = (ym: YearMonthString) => {
    setSelectedMonth(ym);
    setSearchParams({ month: ym }, { replace: true });
  };

  const report = useMemo(
    () => buildMonthlyReport(selectedMonth, habits, completions, today),
    [selectedMonth, habits, completions, today]
  );

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);
  const heatmapGridDays = useMemo(() => getCalendarGridDays(selectedMonth), [selectedMonth]);

  const axisColor = resolvedTheme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = resolvedTheme === 'dark' ? '#1e293b' : '#e2e8f0';
  const accentHex = resolvedTheme === 'dark' ? '#2dd4bf' : '#0f766e';
  const incompleteHex = resolvedTheme === 'dark' ? '#334155' : '#cbd5e1';

  const barChartData = useMemo(
    () =>
      report.habitStats.map((stat) => ({
        name: `${stat.habit.emoji} ${stat.habit.name}`,
        shortName:
          stat.habit.name.length > 18
            ? `${stat.habit.emoji} ${stat.habit.name.slice(0, 17)}…`
            : `${stat.habit.emoji} ${stat.habit.name}`,
        percent: stat.rate !== null ? Math.round(stat.rate * 100) : 0,
        completed: stat.completedDays,
        active: stat.activeDays,
        color: getHabitColorHex(stat.habit.color, resolvedTheme),
      })),
    [report.habitStats, resolvedTheme]
  );

  const donutData = useMemo(
    () => [
      { name: 'Completed', value: report.totalCompleted, color: accentHex },
      { name: 'Incomplete', value: report.totalIncomplete, color: incompleteHex },
    ],
    [report.totalCompleted, report.totalIncomplete, accentHex, incompleteHex]
  );

  const deltaPoints =
    report.previousMonthDelta !== null ? Math.round(report.previousMonthDelta * 100) : null;

  return (
    <div className="space-y-6">
      {/* Header & Month Selector */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              Analytics
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                report.isFinalized
                  ? 'bg-surface-muted text-text-muted'
                  : 'bg-accent-soft text-accent-text'
              }`}
            >
              {report.isFinalized ? 'Finalized report' : 'Live report (so far)'}
            </span>
          </div>
          <p className="mt-1 text-sm text-text-muted">
            {report.isFinalized
              ? `Full-month summary for ${formatMonthTitle(selectedMonth)}.`
              : `Tracking ${formatMonthShortName(selectedMonth)} through today (${report.evaluationEndDate}).`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-soft">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => {
              const prev = availableMonths[monthIdx - 1];
              if (prev) selectMonth(prev);
            }}
            aria-label="Previous month"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-text transition hover:bg-surface-muted disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[132px] text-center text-sm font-semibold text-text">
            {formatMonthTitle(selectedMonth)}
          </span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => {
              const next = availableMonths[monthIdx + 1];
              if (next) selectMonth(next);
            }}
            aria-label="Next month"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-text transition hover:bg-surface-muted disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {!report.hasAnyData ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title={`No tracking data for ${formatMonthTitle(selectedMonth)}`}
          description="Create habits and check them off daily, or load sample data in Settings to explore monthly reports."
          action={
            <Link
              to="/habits"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover"
            >
              Manage habits
            </Link>
          }
        />
      ) : (
        <>
          {/* 1. Summary Stat Cards */}
          <section
            aria-label="Monthly summary statistics"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
          >
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-5">
              <p className="text-xs font-medium text-text-muted">Habits tracked</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text sm:text-3xl">
                {report.totalHabitsTracked}
              </p>
              <p className="mt-1 text-xs text-text-subtle">Active in this month</p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-5">
              <p className="text-xs font-medium text-text-muted">Completed</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text sm:text-3xl">
                {report.totalCompleted}
              </p>
              <p className="mt-1 text-xs text-text-subtle">Check-ins recorded</p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-5">
              <p className="text-xs font-medium text-text-muted">Incomplete</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text sm:text-3xl">
                {report.totalIncomplete}
              </p>
              <p className="mt-1 text-xs text-text-subtle">Active days unchecked</p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-5">
              <p className="text-xs font-medium text-text-muted">Overall consistency</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text sm:text-3xl">
                {formatPercent(report.overallRate)}
              </p>
              {deltaPoints !== null ? (
                <p
                  className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                    deltaPoints > 0
                      ? 'text-success'
                      : deltaPoints < 0
                      ? 'text-danger'
                      : 'text-text-subtle'
                  }`}
                >
                  {deltaPoints > 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : deltaPoints < 0 ? (
                    <TrendingDown className="h-3.5 w-3.5" />
                  ) : null}
                  <span>
                    {deltaPoints > 0 ? '+' : ''}
                    {deltaPoints}% vs previous month
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-xs text-text-subtle">No prior month baseline</p>
              )}
            </div>
          </section>

          {/* Best Performing & Needs Improvement */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-success" />
                <h2 className="text-base font-semibold text-text">Best-performing habits</h2>
              </div>
              {report.bestPerforming.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  No habits reached 70% consistency yet this month. Keep going!
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {report.bestPerforming.map((stat) => (
                    <li
                      key={stat.habit.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-bg px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span>{stat.habit.emoji}</span>
                        <span className="truncate text-sm font-medium text-text">
                          {stat.habit.name}
                        </span>
                      </div>
                      <div className="ml-2 shrink-0 text-right">
                        <span className="text-sm font-bold tabular-nums text-success">
                          {formatPercent(stat.rate)}
                        </span>
                        <span className="ml-2 text-xs text-text-subtle">
                          ({stat.completedDays}/{stat.activeDays}d)
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <h2 className="text-base font-semibold text-text">Needs improvement</h2>
              </div>
              {report.needsImprovement.length === 0 ? (
                <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-success/10 px-3.5 py-3 text-sm font-medium text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Nothing needs improvement this month — every habit is 70% or higher!</span>
                </div>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {report.needsImprovement.map((stat) => (
                    <li
                      key={stat.habit.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-bg px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span>{stat.habit.emoji}</span>
                        <span className="truncate text-sm font-medium text-text">
                          {stat.habit.name}
                        </span>
                      </div>
                      <div className="ml-2 shrink-0 text-right">
                        <span className="text-sm font-bold tabular-nums text-warning">
                          {formatPercent(stat.rate)}
                        </span>
                        <span className="ml-2 text-xs text-text-subtle">
                          ({stat.completedDays}/{stat.activeDays}d)
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* 2. Daily Trend + 5. Donut */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section
              aria-label="Daily completion trend chart"
              className="rounded-2xl border border-border bg-surface p-5 shadow-soft lg:col-span-8"
            >
              <h2 className="text-base font-semibold text-text">Daily completion % trend</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Share of active habits completed on each day of {formatMonthShortName(selectedMonth)}
              </p>

              <div className="mt-4 h-64 w-full" role="img" aria-label="Area chart of daily habit completion percentage across the month">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={report.dailySeries}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dailyTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={accentHex} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={accentHex} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: resolvedTheme === 'dark' ? '#111827' : '#ffffff',
                        borderColor: gridColor,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value: unknown) => [
                        value === null ? '—' : `${String(value)}%`,
                        'Completion',
                      ]}
                      labelFormatter={(label) => `${formatMonthShortName(selectedMonth)} ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="rate"
                      stroke={accentHex}
                      strokeWidth={2.2}
                      fill="url(#dailyTrendFill)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 5. Donut chart: Completed vs Incomplete */}
            <section
              aria-label="Completed versus incomplete breakdown"
              className="rounded-2xl border border-border bg-surface p-5 shadow-soft lg:col-span-4"
            >
              <h2 className="text-base font-semibold text-text">Completed vs incomplete</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Total active habit-days in {formatMonthShortName(selectedMonth)}
              </p>

              <div
                className="relative mt-4 h-56 w-full"
                role="img"
                aria-label={`Donut chart: ${report.totalCompleted} completed and ${report.totalIncomplete} incomplete`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: resolvedTheme === 'dark' ? '#111827' : '#ffffff',
                        borderColor: gridColor,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tabular-nums text-text">
                    {formatPercent(report.overallRate)}
                  </span>
                  <span className="text-[11px] text-text-muted">overall</span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-center gap-5 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accentHex }} />
                  Completed ({report.totalCompleted})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: incompleteHex }}
                  />
                  Incomplete ({report.totalIncomplete})
                </span>
              </div>
            </section>
          </div>

          {/* 3. Horizontal Bar Chart + 4. Calendar Heatmap */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section
              aria-label="Completion rate per habit"
              className="rounded-2xl border border-border bg-surface p-5 shadow-soft lg:col-span-7"
            >
              <h2 className="text-base font-semibold text-text">Completion % per habit</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Calculated only over each habit&apos;s active days this month
              </p>

              <div
                className="mt-4 w-full"
                style={{ height: Math.max(220, barChartData.length * 44) }}
                role="img"
                aria-label="Horizontal bar chart of completion percentage for each habit"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={148}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: resolvedTheme === 'dark' ? '#111827' : '#ffffff',
                        borderColor: gridColor,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(_value: unknown, _name, item) => {
                        const payload = item?.payload as
                          | { percent: number; completed: number; active: number }
                          | undefined;
                        if (!payload) return ['—', 'Rate'];
                        return [
                          `${payload.percent}% (${payload.completed}/${payload.active} days)`,
                          'Completion',
                        ];
                      }}
                    />
                    <Bar dataKey="percent" radius={[0, 8, 8, 0]} barSize={22}>
                      {barChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 4. Calendar Heatmap */}
            <section
              aria-label="Monthly consistency heatmap"
              className="rounded-2xl border border-border bg-surface p-5 shadow-soft lg:col-span-5"
            >
              <h2 className="text-base font-semibold text-text">Consistency heatmap</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Darker shade means more active habits completed that day
              </p>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="py-1 text-[11px] font-semibold text-text-subtle">
                    {day}
                  </div>
                ))}
                {heatmapGridDays.map((date) => {
                  const inMonth = getYearMonth(date) === selectedMonth;
                  const isFuture = isFutureLocalDate(date, today);
                  let active = 0;
                  let completed = 0;
                  if (inMonth && !isFuture) {
                    for (const h of habits) {
                      if (isHabitActiveOnDate(h, date)) {
                        active += 1;
                        if (completionSet.has(completionKey(h.id, date))) {
                          completed += 1;
                        }
                      }
                    }
                  }

                  const share = active > 0 ? completed / active : null;
                  const dayNum = Number(date.slice(8, 10));

                  let cellClass = 'bg-surface-muted/40 text-text-subtle border-transparent';
                  if (inMonth && !isFuture && share !== null) {
                    if (share === 1) cellClass = 'bg-accent text-[rgb(var(--color-on-accent))] border-transparent';
                    else if (share >= 0.7) cellClass = 'bg-accent/70 text-white border-transparent';
                    else if (share >= 0.4) cellClass = 'bg-accent/40 text-text border-transparent';
                    else if (share > 0) cellClass = 'bg-accent/20 text-text border-transparent';
                    else cellClass = 'bg-surface-muted text-text-muted border-border';
                  }

                  return (
                    <div
                      key={date}
                      title={
                        inMonth && !isFuture && share !== null
                          ? `${date}: ${completed}/${active} (${Math.round(share * 100)}%)`
                          : date
                      }
                      className={`flex h-9 items-center justify-center rounded-lg border text-xs font-medium tabular-nums ${
                        !inMonth ? 'opacity-20' : ''
                      } ${cellClass}`}
                    >
                      {inMonth ? dayNum : ''}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] text-text-muted">
                <span>Less</span>
                <span className="h-3 w-3 rounded bg-surface-muted" />
                <span className="h-3 w-3 rounded bg-accent/20" />
                <span className="h-3 w-3 rounded bg-accent/40" />
                <span className="h-3 w-3 rounded bg-accent/70" />
                <span className="h-3 w-3 rounded bg-accent" />
                <span>More</span>
              </div>
            </section>
          </div>

          {/* Accessible Data Table Summary */}
          <details className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
            <summary className="cursor-pointer text-sm font-semibold text-text">
              View accessible habit breakdown table
            </summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-text-muted">
                    <th className="py-2 pr-4">Habit</th>
                    <th className="py-2 pr-4">Active days</th>
                    <th className="py-2 pr-4">Completed</th>
                    <th className="py-2 pr-4">Incomplete</th>
                    <th className="py-2 pr-4">Rate</th>
                    <th className="py-2">Best streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {report.habitStats.map((stat) => (
                    <tr key={stat.habit.id}>
                      <td className="py-2.5 pr-4 font-medium text-text">
                        {stat.habit.emoji} {stat.habit.name}
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums text-text-muted">
                        {stat.activeDays}
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums text-text-muted">
                        {stat.completedDays}
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums text-text-muted">
                        {stat.incompleteDays}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold tabular-nums text-text">
                        {formatPercent(stat.rate)}
                      </td>
                      <td className="py-2.5 tabular-nums text-text-muted">
                        {stat.longestStreak}d
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
