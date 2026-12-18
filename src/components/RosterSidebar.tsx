'use client';

import { AlertTriangle, Check, Clock, Search } from 'lucide-react';
import { computeEmployeeTrend } from '@/lib/analytics';
import type { PublicUser } from '@/lib/session';
import type { MonthlyReview } from '@/lib/types';

export type RosterFilter = 'all' | 'pending' | 'reviewed' | 'attention';

export function RosterSidebar({
  employees,
  reviews,
  selectedMonth,
  selectedEmployeeId,
  filter,
  searchQuery,
  onFilterChange,
  onSearchChange,
  onSelectEmployee,
}: {
  employees: PublicUser[];
  reviews: MonthlyReview[];
  selectedMonth: string;
  selectedEmployeeId: string;
  filter: RosterFilter;
  searchQuery: string;
  onFilterChange: (f: RosterFilter) => void;
  onSearchChange: (q: string) => void;
  onSelectEmployee: (id: string) => void;
}) {
  const monthReviewByEmp = new Map(
    reviews
      .filter((r) => r.review_month === selectedMonth)
      .map((r) => [r.employee_id, r])
  );

  const enriched = employees.map((emp) => {
    const empHistory = reviews.filter(
      (r) => r.employee_id === emp.id && r.review_month <= selectedMonth
    );
    const trend = computeEmployeeTrend(empHistory);
    const currentReview = monthReviewByEmp.get(emp.id) ?? null;
    return { emp, currentReview, trend };
  });

  const pendingCount = enriched.filter((x) => !x.currentReview).length;
  const reviewedCount = enriched.filter((x) => Boolean(x.currentReview)).length;
  const attentionCount = enriched.filter((x) =>
    Boolean(x.trend.attentionReason)
  ).length;

  const q = searchQuery.trim().toLowerCase();
  const visible = enriched.filter(({ emp, currentReview, trend }) => {
    if (filter === 'pending' && currentReview) return false;
    if (filter === 'reviewed' && !currentReview) return false;
    if (filter === 'attention' && !trend.attentionReason) return false;
    if (!q) return true;
    return (
      emp.name.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.title.toLowerCase().includes(q)
    );
  });

  const filterButtons: Array<{ id: RosterFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: employees.length },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'reviewed', label: 'Done', count: reviewedCount },
    { id: 'attention', label: 'Flagged', count: attentionCount },
  ];

  return (
    <aside className="flex flex-col rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Team Roster ({employees.length})
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {reviewedCount}/{employees.length} done
          </span>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search team members"
            placeholder="Search name, role, dept..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Roster filter">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onFilterChange(btn.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#0F2942] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span>{btn.label}</span>
                <span className="font-mono tabular-nums opacity-80">
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul
        role="listbox"
        aria-label="Team members"
        className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto"
      >
        {visible.length === 0 ? (
          <li className="px-4 py-8 text-center text-xs text-slate-500">
            No employees match this filter.
          </li>
        ) : (
          visible.map(({ emp, currentReview, trend }) => {
            const isSelected = emp.id === selectedEmployeeId;
            return (
              <li key={emp.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectEmployee(emp.id)}
                  className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#0E7490] ${
                    isSelected
                      ? 'bg-sky-50/90 border-l-3 border-l-[#0E7490]'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {emp.name}
                      </span>
                      {trend.attentionReason && (
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0 text-rose-600"
                          aria-label={trend.attentionReason}
                        />
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500">
                      {emp.department} · {emp.title}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {currentReview ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 tabular-nums">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {Number(currentReview.overall_score).toFixed(1)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Pending
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
