'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { formatMonthLabel } from '@/lib/analytics';
import type { TeamPulseResult } from '@/lib/types';

export function TeamPulsePanel({
  selectedMonth,
  onSelectEmployee,
}: {
  selectedMonth: string;
  onSelectEmployee: (employeeId: string) => void;
}) {
  const [pulse, setPulse] = useState<TeamPulseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGeneratePulse() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/team-pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ review_month: selectedMonth }),
      });
      const data = (await res.json()) as {
        pulse?: TeamPulseResult;
        error?: string;
      };
      if (!res.ok || !data.pulse) {
        setError(data.error ?? 'Failed to run Team Pulse synthesis.');
        return;
      }
      setPulse(data.pulse);
    } catch {
      setError('Network error while running Team Pulse.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
            AI Team Pulse — {formatMonthLabel(selectedMonth)}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Synthesizes all 20 team members&apos; recent Supabase check-ins to surface
            retention/attendance risks and top momentum before month close.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGeneratePulse}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B5F77] focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {loading ? 'Synthesizing 20 employees...' : pulse ? 'Refresh Team Pulse' : 'Run Team Pulse'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
        >
          {error}
        </div>
      )}

      {!pulse && !loading && !error && (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Spot cross-shift trends across your 20-person ops team
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Click &ldquo;Run Team Pulse&rdquo; to scan multi-month trajectories and generate an
            actionable briefing for {formatMonthLabel(selectedMonth)}.
          </p>
        </div>
      )}

      {pulse && (
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Executive Summary
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {pulse.provider}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {pulse.executiveSummary}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-900">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                Proactive Attention Signals
              </h3>
              {pulse.attentionSignals.length === 0 ? (
                <p className="text-xs text-slate-600">
                  No multi-month declines detected for this cycle.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {pulse.attentionSignals.map((item) => (
                    <li
                      key={item.employeeId}
                      className="rounded-lg border border-rose-200/70 bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {item.employeeName}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectEmployee(item.employeeId)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E7490] hover:underline"
                        >
                          Open check-in
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-rose-800">{item.signal}</p>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Action: {item.recommendedAction}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-900">
                <Award className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Top Momentum & Benchmarks
              </h3>
              <ul className="space-y-2.5">
                {pulse.topMomentum.map((item) => (
                  <li
                    key={item.employeeId}
                    className="rounded-lg border border-emerald-200/70 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {item.employeeName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectEmployee(item.employeeId)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E7490] hover:underline"
                      >
                        View
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">{item.highlight}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Department Themes
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {pulse.departmentThemes.map((theme, idx) => (
                <li key={idx}>{theme}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
