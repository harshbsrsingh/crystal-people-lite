'use client';

import { useMemo, useState } from 'react';
import { Calendar, Sparkles, Users } from 'lucide-react';
import { formatMonthLabel, summarizeTeamMonth } from '@/lib/analytics';
import { ReviewFormPanel } from './ReviewFormPanel';
import { RosterSidebar, type RosterFilter } from './RosterSidebar';
import { TeamPulsePanel } from './TeamPulsePanel';
import type { PublicUser } from '@/lib/session';
import type { MonthlyReview } from '@/lib/types';

const AVAILABLE_MONTHS = ['2026-12', '2026-11', '2026-10', '2026-09'];

export function ManagerDashboard({
  initialEmployees,
  initialReviews,
}: {
  initialEmployees: PublicUser[];
  initialReviews: MonthlyReview[];
}) {
  const [reviews, setReviews] = useState<MonthlyReview[]>(initialReviews);
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-12');
  const [activeTab, setActiveTab] = useState<'checkin' | 'pulse'>('checkin');
  const [filter, setFilter] = useState<RosterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pick first pending employee in Dec 2026 by default so manager starts right on actionable work
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(() => {
    const reviewedDec = new Set(
      initialReviews
        .filter((r) => r.review_month === '2026-12')
        .map((r) => r.employee_id)
    );
    const firstPending = initialEmployees.find((e) => !reviewedDec.has(e.id));
    return firstPending?.id ?? initialEmployees[0]?.id ?? 'emp-01';
  });

  const summary = useMemo(
    () => summarizeTeamMonth(initialEmployees, reviews, selectedMonth),
    [initialEmployees, reviews, selectedMonth]
  );

  const selectedEmployee =
    initialEmployees.find((e) => e.id === selectedEmployeeId) ??
    initialEmployees[0];

  const existingReview = useMemo(
    () =>
      reviews.find(
        (r) =>
          r.employee_id === selectedEmployee?.id &&
          r.review_month === selectedMonth
      ) ?? null,
    [reviews, selectedEmployee?.id, selectedMonth]
  );

  const selectedEmployeeHistory = useMemo(
    () => reviews.filter((r) => r.employee_id === selectedEmployee?.id),
    [reviews, selectedEmployee?.id]
  );

  function handleReviewSaved(saved: MonthlyReview) {
    setReviews((prev) => {
      const idx = prev.findIndex(
        (r) =>
          r.employee_id === saved.employee_id &&
          r.review_month === saved.review_month
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Manager Check-In Console
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Score direct reports monthly across Output Quality, Attendance, and Teamwork.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <label htmlFor="cycle-month-select" className="sr-only">
              Review cycle month
            </label>
            <select
              id="cycle-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
            >
              {AVAILABLE_MONTHS.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>
          </div>

          <div
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5"
            role="tablist"
            aria-label="Manager workspace view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'checkin'}
              onClick={() => setActiveTab('checkin')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'checkin'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Check-Ins
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pulse'}
              onClick={() => setActiveTab('pulse')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'pulse'
                  ? 'bg-[#0E7490] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI Team Pulse
            </button>
          </div>
        </div>
      </div>

      <section
        aria-label="Monthly team metrics"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Cycle Completion
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.reviewedCount}/{summary.totalEmployees}
            </span>
            <span className="text-xs text-slate-500">
              {summary.pendingCount} pending
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Team Avg ({formatMonthLabel(selectedMonth).split(' ')[0]})
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.teamAverageOverall !== null
                ? summary.teamAverageOverall.toFixed(2)
                : '—'}
            </span>
            <span className="text-xs text-slate-500">/ 5.0</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Dimension Averages
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-slate-700 tabular-nums">
            <span>
              Out:{' '}
              <strong>
                {summary.dimensionAverages.output_quality?.toFixed(1) ?? '—'}
              </strong>
            </span>
            <span>
              Att:{' '}
              <strong>
                {summary.dimensionAverages.attendance?.toFixed(1) ?? '—'}
              </strong>
            </span>
            <span>
              Team:{' '}
              <strong>
                {summary.dimensionAverages.teamwork?.toFixed(1) ?? '—'}
              </strong>
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Attention Signals
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-rose-700 tabular-nums">
              {summary.attentionCount}
            </span>
            <span className="text-xs text-slate-500">
              declining or ≤ 2/5
            </span>
          </div>
        </div>
      </section>

      {activeTab === 'pulse' ? (
        <TeamPulsePanel
          key={selectedMonth}
          selectedMonth={selectedMonth}
          onSelectEmployee={(empId) => {
            setSelectedEmployeeId(empId);
            setActiveTab('checkin');
          }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <RosterSidebar
              employees={initialEmployees}
              reviews={reviews}
              selectedMonth={selectedMonth}
              selectedEmployeeId={selectedEmployee?.id ?? ''}
              filter={filter}
              searchQuery={searchQuery}
              onFilterChange={setFilter}
              onSearchChange={setSearchQuery}
              onSelectEmployee={setSelectedEmployeeId}
            />
          </div>

          <div className="lg:col-span-8">
            {selectedEmployee && (
              <ReviewFormPanel
                key={`${selectedEmployee.id}-${selectedMonth}`}
                employee={selectedEmployee}
                selectedMonth={selectedMonth}
                existingReview={existingReview}
                employeeHistory={selectedEmployeeHistory}
                onReviewSaved={handleReviewSaved}
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
