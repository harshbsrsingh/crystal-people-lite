'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { computeEmployeeTrend, formatShortMonth } from '@/lib/analytics';
import { ReviewTimeline } from './ReviewTimeline';
import { ScoreBadge } from './ScoreBadge';
import { ScoreTrendChart } from './ScoreTrendChart';
import type { PublicUser } from '@/lib/session';
import type { EmployeeTrajectoryBrief, MonthlyReview } from '@/lib/types';

export function EmployeeDashboard({
  employee,
  initialReviews,
}: {
  employee: PublicUser;
  initialReviews: MonthlyReview[];
}) {
  const [brief, setBrief] = useState<EmployeeTrajectoryBrief | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  const stats = useMemo(
    () => computeEmployeeTrend(initialReviews),
    [initialReviews]
  );

  async function handleGenerateBrief() {
    setBriefLoading(true);
    setBriefError(null);
    try {
      const res = await fetch('/api/ai/employee-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employee_id: employee.id }),
      });
      const data = (await res.json()) as {
        brief?: EmployeeTrajectoryBrief;
        error?: string;
      };
      if (!res.ok || !data.brief) {
        setBriefError(data.error ?? 'Could not generate growth brief.');
        return;
      }
      setBrief(data.brief);
    } catch {
      setBriefError('Network error while generating your growth brief.');
    } finally {
      setBriefLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {employee.name}
              </h1>
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {employee.department}
              </span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{employee.title}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {employee.location}
              </span>
            </p>
          </div>

          {stats.latestReview && (
            <div className="text-right">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Latest ({formatShortMonth(stats.latestReview.review_month)})
              </div>
              <div className="mt-1 flex items-center justify-end gap-2">
                <ScoreBadge score={Number(stats.latestReview.overall_score)} size="md" />
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Overall Average
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {stats.averageOverall !== null
                  ? stats.averageOverall.toFixed(2)
                  : '—'}
              </span>
              {stats.overallDelta !== null && stats.overallDelta !== 0 && (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono text-xs font-medium tabular-nums ${
                    stats.overallDelta > 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {stats.overallDelta > 0 ? (
                    <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3 w-3" aria-hidden="true" />
                  )}
                  {stats.overallDelta > 0
                    ? `+${stats.overallDelta.toFixed(1)}`
                    : stats.overallDelta.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Output Avg
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {stats.averagesByDimension.output_quality?.toFixed(1) ?? '—'}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Attendance Avg
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {stats.averagesByDimension.attendance?.toFixed(1) ?? '—'}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Teamwork Avg
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {stats.averagesByDimension.teamwork?.toFixed(1) ?? '—'}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#0E7490]/25 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Sparkles className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
              Personal Growth & Action Brief
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Turns your past monthly ratings and manager notes into concrete steps for next month.
            </p>
          </div>

          <button
            type="button"
            disabled={briefLoading || initialReviews.length === 0}
            onClick={handleGenerateBrief}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B5F77] focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-50"
          >
            {briefLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {briefLoading
              ? 'Analyzing your timeline...'
              : brief
                ? 'Refresh Growth Brief'
                : 'Analyze My Growth Trajectory'}
          </button>
        </div>

        {briefError && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            {briefError}
          </div>
        )}

        {brief && (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900">
                {brief.headline}
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {brief.provider}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-700">
              {brief.trajectorySummary}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Key Strengths
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {brief.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-sky-200/80 bg-sky-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Target className="h-3.5 w-3.5 text-[#0E7490]" aria-hidden="true" />
                  Next Month Focus: {brief.focusArea.dimension}
                </div>
                <p className="mt-1.5 text-xs text-slate-700">
                  {brief.focusArea.summary}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {brief.focusArea.concreteSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      <ScoreTrendChart reviews={initialReviews} />

      <ReviewTimeline reviews={initialReviews} />
    </main>
  );
}
