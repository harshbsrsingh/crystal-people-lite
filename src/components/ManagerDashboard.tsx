'use client';

import { useMemo, useState } from 'react';
import { Calendar, Download, Grid3X3, Sparkles, Users } from 'lucide-react';
import {
  buildReviewsCsv,
  formatMonthLabel,
  summarizeTeamMonth,
} from '@/lib/analytics';
import { ReviewFormPanel } from './ReviewFormPanel';
import {
  RosterSidebar,
  type RosterFilter,
  type RosterSort,
} from './RosterSidebar';
import { TeamMatrixPanel } from './TeamMatrixPanel';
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
  const [activeTab, setActiveTab] = useState<'checkin' | 'matrix' | 'pulse'>(
    'checkin'
  );
  const [filter, setFilter] = useState<RosterFilter>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<RosterSort>('pending_first');
  const [searchQuery, setSearchQuery] = useState('');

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

  const completionPct =
    summary.totalEmployees > 0
      ? Math.round((summary.reviewedCount / summary.totalEmployees) * 100)
      : 0;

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

  const remainingPendingIds = useMemo(() => {
    const done = new Set(
      reviews
        .filter((r) => r.review_month === selectedMonth)
        .map((r) => r.employee_id)
    );
    return initialEmployees
      .filter((e) => !done.has(e.id) && e.id !== selectedEmployee?.id)
      .map((e) => e.id);
  }, [initialEmployees, reviews, selectedMonth, selectedEmployee?.id]);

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

  function handleExportCsv() {
    const csv = buildReviewsCsv(initialEmployees, reviews, selectedMonth);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crystal-people-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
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

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <div
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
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
              aria-selected={activeTab === 'matrix'}
              onClick={() => setActiveTab('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'matrix'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
              Team Matrix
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
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Cycle Completion
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#0E7490] tabular-nums">
              {completionPct}%
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.reviewedCount}/{summary.totalEmployees}
            </span>
            <span className="text-xs text-slate-500">
              {summary.pendingCount} pending
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0E7490] transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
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
          <p className="mt-2 text-[11px] text-slate-500">
            Across {summary.reviewedCount} submitted check-ins
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Dimension Averages
          </div>
          <div className="mt-2.5 space-y-1 font-mono text-xs text-slate-700 tabular-nums">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-slate-500">Output</span>
              <strong>{summary.dimensionAverages.output_quality?.toFixed(2) ?? '—'}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-slate-500">Attendance</span>
              <strong>{summary.dimensionAverages.attendance?.toFixed(2) ?? '—'}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-slate-500">Teamwork</span>
              <strong>{summary.dimensionAverages.teamwork?.toFixed(2) ?? '—'}</strong>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Attention Signals
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-rose-700 tabular-nums">
              {summary.attentionCount}
            </span>
            <span className="text-xs text-slate-500">declining or ≤ 2/5</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilter('attention');
              setActiveTab('checkin');
            }}
            className="mt-2 text-[11px] font-semibold text-[#0E7490] hover:underline"
          >
            Filter flagged employees →
          </button>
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
      ) : activeTab === 'matrix' ? (
        <TeamMatrixPanel
          employees={initialEmployees}
          reviews={reviews}
          selectedMonth={selectedMonth}
          months={AVAILABLE_MONTHS}
          onJumpToReview={(empId, month) => {
            setSelectedEmployeeId(empId);
            setSelectedMonth(month);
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
              departmentFilter={departmentFilter}
              sortBy={sortBy}
              searchQuery={searchQuery}
              onFilterChange={setFilter}
              onDepartmentChange={setDepartmentFilter}
              onSortChange={setSortBy}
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
                hasNextPending={remainingPendingIds.length > 0}
                onReviewSaved={handleReviewSaved}
                onAdvancePending={() => {
                  if (remainingPendingIds[0]) {
                    setSelectedEmployeeId(remainingPendingIds[0]);
                  }
                }}
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
