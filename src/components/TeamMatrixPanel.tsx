'use client';

import { ArrowUpRight, Building2, Grid3X3 } from 'lucide-react';
import {
  formatMonthLabel,
  formatShortMonth,
  summarizeDepartments,
} from '@/lib/analytics';
import { EmployeeAvatar } from './EmployeeAvatar';
import type { PublicUser } from '@/lib/session';
import type { MonthlyReview } from '@/lib/types';

function cellTone(score: number): string {
  if (score >= 4.5) return 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/80';
  if (score >= 3.5) return 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100/80';
  if (score >= 2.5) return 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/80';
  return 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100/80';
}

export function TeamMatrixPanel({
  employees,
  reviews,
  selectedMonth,
  months,
  onJumpToReview,
}: {
  employees: PublicUser[];
  reviews: MonthlyReview[];
  selectedMonth: string;
  months: string[];
  onJumpToReview: (employeeId: string, month: string) => void;
}) {
  const departments = summarizeDepartments(employees, reviews, selectedMonth);
  const chronologicalMonths = [...months].sort((a, b) => a.localeCompare(b));

  const reviewLookup = new Map<string, MonthlyReview>();
  for (const r of reviews) {
    reviewLookup.set(`${r.employee_id}:${r.review_month}`, r);
  }

  return (
    <div className="space-y-6">
      <section aria-label="Department breakdown" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Building2 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
            Department Health — {formatMonthLabel(selectedMonth)}
          </h2>
          <span className="text-xs text-slate-500">
            5 Cold-Chain Operations Units
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {departments.map((dept) => {
            const pct =
              dept.totalEmployees > 0
                ? Math.round((dept.reviewedCount / dept.totalEmployees) * 100)
                : 0;
            return (
              <div
                key={dept.department}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]"
              >
                <div className="truncate text-xs font-semibold text-slate-900">
                  {dept.department}
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {dept.averageOverall !== null
                      ? dept.averageOverall.toFixed(2)
                      : '—'}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {dept.reviewedCount}/{dept.totalEmployees} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0E7490] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2.5 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums">
                  <span>O:{dept.outputAvg?.toFixed(1) ?? '—'}</span>
                  <span>A:{dept.attendanceAvg?.toFixed(1) ?? '—'}</span>
                  <span>T:{dept.teamworkAvg?.toFixed(1) ?? '—'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Grid3X3 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
              20-Employee Score Matrix
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Click any score or pending cell to open that check-in directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-emerald-900">
              4.5+ Exceeding
            </span>
            <span className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-sky-900">
              3.5–4.4 Solid
            </span>
            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-amber-900">
              2.5–3.4 Dev
            </span>
            <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-rose-900">
              &lt;2.5 Alert
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Employee</th>
                <th className="px-3 py-3">Department</th>
                {chronologicalMonths.map((ym) => (
                  <th key={ym} className="px-3 py-3 text-center">
                    {formatShortMonth(ym)}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <EmployeeAvatar
                        name={emp.name}
                        department={emp.department}
                        size="sm"
                      />
                      <div>
                        <div className="font-semibold text-slate-900">
                          {emp.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {emp.title}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {emp.department}
                  </td>
                  {chronologicalMonths.map((ym) => {
                    const rev = reviewLookup.get(`${emp.id}:${ym}`);
                    return (
                      <td key={ym} className="px-2 py-2 text-center">
                        {rev ? (
                          <button
                            type="button"
                            onClick={() => onJumpToReview(emp.id, ym)}
                            title={`${emp.name} (${ym}): Output ${rev.output_quality}, Attendance ${rev.attendance}, Teamwork ${rev.teamwork}`}
                            className={`inline-flex w-16 flex-col items-center rounded-md border py-1 font-mono transition ${cellTone(
                              Number(rev.overall_score)
                            )}`}
                          >
                            <span className="text-xs font-semibold tabular-nums">
                              {Number(rev.overall_score).toFixed(1)}
                            </span>
                            <span className="text-[9px] opacity-80 tabular-nums">
                              {rev.output_quality}/{rev.attendance}/{rev.teamwork}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onJumpToReview(emp.id, ym)}
                            className="inline-flex w-16 items-center justify-center rounded-md border border-dashed border-amber-300 bg-amber-50/40 py-2 text-[10px] font-medium text-amber-800 transition hover:bg-amber-100/60"
                          >
                            Pending
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onJumpToReview(emp.id, selectedMonth)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#0E7490] hover:bg-sky-50"
                    >
                      Open
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
