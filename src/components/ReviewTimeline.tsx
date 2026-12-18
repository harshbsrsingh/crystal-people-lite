import { CalendarCheck2, MessageSquareText, TrendingDown, TrendingUp } from 'lucide-react';
import { formatMonthLabel, formatReviewTimestamp } from '@/lib/analytics';
import { ScoreBadge } from './ScoreBadge';
import type { MonthlyReview } from '@/lib/types';

export function ReviewTimeline({ reviews }: { reviews: MonthlyReview[] }) {
  const ordered = [...reviews].sort((a, b) =>
    b.review_month.localeCompare(a.review_month)
  );

  if (ordered.length === 0) {
    return (
      <div
        role="status"
        className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
      >
        <CalendarCheck2 className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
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
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          Check-In Timeline ({ordered.length}{' '}
          {ordered.length === 1 ? 'month' : 'months'})
        </h2>
        <span className="text-xs text-slate-500">Newest first</span>
      </div>

      <ol className="relative space-y-5 border-l-2 border-slate-200 pl-5 sm:pl-6">
        {ordered.map((review, index) => {
          const older = ordered[index + 1];
          const delta = older
            ? Number(
                (Number(review.overall_score) - Number(older.overall_score)).toFixed(2)
              )
            : null;

          return (
            <li key={review.id} className="relative">
              <span
                aria-hidden="true"
                className={`absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-white sm:-left-[31px] ${
                  index === 0 ? 'bg-[#0E7490]' : 'bg-slate-400'
                }`}
              />

              <article className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {formatMonthLabel(review.review_month)}
                      </h3>
                      {index === 0 && (
                        <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-[#0E7490]">
                          Latest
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
                      Reviewed by <strong className="font-medium text-slate-700">{review.manager_name}</strong> ·{' '}
                      <time dateTime={review.created_at}>
                        {formatReviewTimestamp(review.created_at)}
                      </time>
                    </p>
                  </div>

                  <ScoreBadge score={Number(review.overall_score)} size="md" />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                    <div className="text-[11px] text-slate-500">Output Quality</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {review.output_quality}
                      <span className="text-xs font-normal text-slate-400">/5</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                    <div className="text-[11px] text-slate-500">Attendance</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {review.attendance}
                      <span className="text-xs font-normal text-slate-400">/5</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                    <div className="text-[11px] text-slate-500">Teamwork</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {review.teamwork}
                      <span className="text-xs font-normal text-slate-400">/5</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <MessageSquareText className="h-3.5 w-3.5 text-[#0E7490]" aria-hidden="true" />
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
    </section>
  );
}
