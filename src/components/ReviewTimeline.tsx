'use client';

import { useState } from 'react';
import {
  CalendarCheck2,
  MessageSquareText,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatMonthLabel, formatReviewTimestamp } from '@/lib/analytics';
import { ScoreBadge } from './ScoreBadge';
import type { MonthlyReview } from '@/lib/types';

function ScorePipBar({
  label,
  value,
  accentClass,
}: {
  label: string;
  value: number;
  accentClass: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/75 px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-600">{label}</span>
        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
          {value}
          <span className="text-[11px] font-normal text-slate-400">/5</span>
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`h-1.5 rounded-full ${
              step <= value ? accentClass : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function ReviewTimeline({
  reviews,
  highlightedMonth,
}: {
  reviews: MonthlyReview[];
  highlightedMonth: string | null;
}) {
  const [search, setSearch] = useState('');
  const ordered = [...reviews].sort((a, b) =>
    b.review_month.localeCompare(a.review_month)
  );

  const q = search.trim().toLowerCase();
  const visible = q
    ? ordered.filter(
        (r) =>
          r.comment.toLowerCase().includes(q) ||
          formatMonthLabel(r.review_month).toLowerCase().includes(q)
      )
    : ordered;

  if (ordered.length === 0) {
    return (
      <div
        role="status"
        className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
      >
        <CalendarCheck2
          className="mx-auto h-8 w-8 text-slate-400"
          aria-hidden="true"
        />
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          No monthly reviews yet
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Your monthly check-in history and manager feedback will appear here once submitted.
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Monthly check-in timeline" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Check-In Timeline ({ordered.length}{' '}
            {ordered.length === 1 ? 'month' : 'months'})
          </h2>
          <p className="text-xs text-slate-500">Newest check-ins first</p>
        </div>

        <div className="no-print relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search feedback notes"
            placeholder="Filter feedback or month..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 text-center text-xs text-slate-500">
          No timeline entries match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <ol className="relative space-y-5 border-l-2 border-slate-200 pl-5 sm:pl-6">
          {visible.map((review) => {
            const globalIdx = ordered.findIndex((o) => o.id === review.id);
            const older = ordered[globalIdx + 1];
            const delta = older
              ? Number(
                  (
                    Number(review.overall_score) - Number(older.overall_score)
                  ).toFixed(2)
                )
              : null;
            const isHighlighted = highlightedMonth === review.review_month;

            return (
              <li
                key={review.id}
                id={`review-${review.review_month}`}
                className="relative"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-white sm:-left-[31px] ${
                    isHighlighted || globalIdx === 0
                      ? 'bg-[#0E7490]'
                      : 'bg-slate-400'
                  }`}
                />

                <article
                  className={`rounded-xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,41,66,0.04)] transition ${
                    isHighlighted
                      ? 'border-[#0E7490] ring-2 ring-[#0E7490]/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {formatMonthLabel(review.review_month)}
                        </h3>
                        {globalIdx === 0 && (
                          <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-[#0E7490]">
                            Latest
                          </span>
                        )}
                        {review.ai_coaching_used && (
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            <Sparkles className="h-2.5 w-2.5 text-[#0E7490]" aria-hidden="true" />
                            Coached
                          </span>
                        )}
                        {delta !== null && delta !== 0 && (
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                              delta > 0
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-rose-50 text-rose-800'
                            }`}
                          >
                            {delta > 0 ? (
                              <TrendingUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <TrendingDown className="h-3 w-3" aria-hidden="true" />
                            )}
                            {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} vs prior
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Reviewed by{' '}
                        <strong className="font-medium text-slate-700">
                          {review.manager_name}
                        </strong>{' '}
                        ·{' '}
                        <time dateTime={review.created_at}>
                          {formatReviewTimestamp(review.created_at)}
                        </time>
                      </p>
                    </div>

                    <ScoreBadge score={Number(review.overall_score)} size="md" />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                    <ScorePipBar
                      label="Output Quality"
                      value={review.output_quality}
                      accentClass="bg-[#0F2942]"
                    />
                    <ScorePipBar
                      label="Attendance"
                      value={review.attendance}
                      accentClass="bg-[#0E7490]"
                    />
                    <ScorePipBar
                      label="Teamwork"
                      value={review.teamwork}
                      accentClass="bg-emerald-600"
                    />
                  </div>

                  <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <MessageSquareText
                        className="h-3.5 w-3.5 text-[#0E7490]"
                        aria-hidden="true"
                      />
                      Manager Feedback
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                      {review.comment}
                    </p>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
