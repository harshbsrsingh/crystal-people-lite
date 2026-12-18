'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  SCORE_RUBRIC,
  computeEmployeeTrend,
  computeOverallScore,
  formatMonthLabel,
  formatReviewTimestamp,
  formatShortMonth,
} from '@/lib/analytics';
import { ScoreBadge } from './ScoreBadge';
import type { PublicUser } from '@/lib/session';
import type { CoachFeedbackResult, MonthlyReview } from '@/lib/types';

type DimensionKey = 'output_quality' | 'attendance' | 'teamwork';

const ALIGNMENT_BADGES: Record<
  CoachFeedbackResult['alignmentStatus'],
  { label: string; classes: string }
> = {
  aligned: {
    label: 'Aligned with Scores',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  score_comment_gap: {
    label: 'Score–Comment Gap Detected',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  too_vague: {
    label: 'Needs Specifics',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
  },
};

export function ReviewFormPanel({
  employee,
  selectedMonth,
  existingReview,
  employeeHistory,
  onReviewSaved,
}: {
  employee: PublicUser;
  selectedMonth: string;
  existingReview: MonthlyReview | null;
  employeeHistory: MonthlyReview[];
  onReviewSaved: (review: MonthlyReview) => void;
}) {
  const [outputQuality, setOutputQuality] = useState<number>(
    existingReview?.output_quality ?? 4
  );
  const [attendance, setAttendance] = useState<number>(
    existingReview?.attendance ?? 4
  );
  const [teamwork, setTeamwork] = useState<number>(
    existingReview?.teamwork ?? 4
  );
  const [comment, setComment] = useState<string>(existingReview?.comment ?? '');
  const [aiCoachingUsed, setAiCoachingUsed] = useState<boolean>(
    existingReview?.ai_coaching_used ?? false
  );

  const [coaching, setCoaching] = useState<CoachFeedbackResult | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const priorReviews = employeeHistory
    .filter((r) => r.review_month < selectedMonth)
    .sort((a, b) => b.review_month.localeCompare(a.review_month));
  const trend = computeEmployeeTrend(
    employeeHistory.filter((r) => r.review_month <= selectedMonth)
  );
  const liveOverall = computeOverallScore(outputQuality, attendance, teamwork);

  async function handleRunCoach() {
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employee.id,
          review_month: selectedMonth,
          output_quality: outputQuality,
          attendance,
          teamwork,
          draft_comment: comment,
        }),
      });
      const data = (await res.json()) as {
        coaching?: CoachFeedbackResult;
        error?: string;
      };
      if (!res.ok || !data.coaching) {
        setCoachError(data.error ?? 'Could not run AI feedback coach.');
        return;
      }
      setCoaching(data.coaching);
    } catch {
      setCoachError('Network error while contacting AI feedback coach.');
    } finally {
      setCoachLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employee.id,
          review_month: selectedMonth,
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment,
          ai_coaching_used: aiCoachingUsed,
        }),
      });
      const data = (await res.json()) as {
        review?: MonthlyReview;
        error?: string;
      };
      if (!res.ok || !data.review) {
        setSaveError(data.error ?? 'Failed to save monthly review.');
        return;
      }
      onReviewSaved(data.review);
      setSavedNotice(
        `Saved ${formatMonthLabel(selectedMonth)} check-in at ${formatReviewTimestamp(
          data.review.updated_at
        )}.`
      );
    } catch {
      setSaveError('Network error while saving review.');
    } finally {
      setSaving(false);
    }
  }

  const dimensions: Array<{
    key: DimensionKey;
    value: number;
    setter: (v: number) => void;
  }> = [
    { key: 'output_quality', value: outputQuality, setter: setOutputQuality },
    { key: 'attendance', value: attendance, setter: setAttendance },
    { key: 'teamwork', value: teamwork, setter: setTeamwork },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">
                {employee.name}
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {employee.department}
              </span>
              {existingReview ? (
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  Reviewed for {formatShortMonth(selectedMonth)}
                </span>
              ) : (
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Pending {formatShortMonth(selectedMonth)} Check-In
                </span>
              )}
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

          <div className="text-right">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Draft Overall
            </div>
            <div className="mt-1">
              <ScoreBadge score={liveOverall} size="md" />
            </div>
          </div>
        </div>

        {trend.attentionReason && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <span className="font-semibold">Trajectory Signal:</span>{' '}
              {trend.attentionReason}
            </div>
          </div>
        )}

        {priorReviews.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recent History Before {formatShortMonth(selectedMonth)}
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {priorReviews.slice(0, 3).map((prev) => (
                <div
                  key={prev.id}
                  className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-700">
                      {formatShortMonth(prev.review_month)}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {Number(prev.overall_score).toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                    O:{prev.output_quality} · A:{prev.attendance} · T:{prev.teamwork}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-slate-600">
                    {prev.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {formatMonthLabel(selectedMonth)} Check-In Form
            </h3>
            <p className="text-xs text-slate-500">
              Rate 1–5 across all three dimensions and add concrete coaching feedback.
            </p>
          </div>
          {existingReview && (
            <span className="text-[11px] text-slate-500">
              Last saved {formatReviewTimestamp(existingReview.updated_at)}
            </span>
          )}
        </div>

        <div className="space-y-4">
          {dimensions.map(({ key, value, setter }) => {
            const meta = SCORE_RUBRIC[key];
            const levelText = meta.levels[value as 1 | 2 | 3 | 4 | 5];
            return (
              <fieldset
                key={key}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <legend className="text-xs font-semibold text-slate-900">
                    {meta.label}
                  </legend>
                  <span className="text-xs font-medium text-[#0E7490]">
                    {value}/5 — {levelText}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {meta.description}
                </p>

                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((scoreVal) => {
                    const active = value === scoreVal;
                    return (
                      <button
                        key={scoreVal}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setter(scoreVal)}
                        className={`rounded-lg border py-2 font-mono text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#0E7490] ${
                          active
                            ? 'border-[#0F2942] bg-[#0F2942] text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {scoreVal}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="manager-review-comment"
              className="text-xs font-semibold text-slate-900"
            >
              Written Manager Feedback
            </label>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {comment.length} / 1500
            </span>
          </div>
          <textarea
            id="manager-review-comment"
            rows={4}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`Write specific observations and next-month goals for ${employee.name}...`}
            className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={coachLoading}
              onClick={handleRunCoach}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0E7490]/30 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0E7490] transition hover:bg-sky-100/70 focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
            >
              {coachLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {coachLoading
                ? 'Checking score alignment...'
                : comment.trim()
                  ? 'AI Coach: Check & Sharpen Feedback'
                  : 'AI Coach: Draft Grounded Feedback'}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#163859] focus:outline-none focus:ring-2 focus:ring-[#0E7490] focus:ring-offset-2 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {saving
                ? 'Saving to Supabase...'
                : existingReview
                  ? 'Update Monthly Review'
                  : 'Submit Monthly Review'}
            </button>
          </div>
        </div>

        {coachError && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            {coachError}
          </div>
        )}

        {coaching && (
          <div className="rounded-xl border border-[#0E7490]/25 bg-sky-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-900">
                  {coaching.headline}
                </span>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  ALIGNMENT_BADGES[coaching.alignmentStatus].classes
                }`}
              >
                {ALIGNMENT_BADGES[coaching.alignmentStatus].label}
              </span>
            </div>

            <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
              {coaching.observations.map((obs, idx) => (
                <li key={idx}>{obs}</li>
              ))}
            </ul>

            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Suggested Feedback Draft
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-800">
                {coaching.suggestedComment}
              </p>
              <p className="mt-2 text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800">
                  Next-month focus:
                </span>{' '}
                {coaching.nextMonthAction}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setComment(coaching.suggestedComment);
                      setAiCoachingUsed(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0E7490] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0B5F77]"
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Apply Suggestion
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoaching(null)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Dismiss
                  </button>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {coaching.provider}
                </span>
              </div>
            </div>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            {saveError}
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            {savedNotice}
          </div>
        )}
      </form>
    </div>
  );
}
