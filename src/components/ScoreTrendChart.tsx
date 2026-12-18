'use client';

import { useState } from 'react';
import { formatMonthLabel, formatShortMonth } from '@/lib/analytics';
import type { MonthlyReview } from '@/lib/types';

export function ScoreTrendChart({
  reviews,
  selectedMonth,
  onSelectMonth,
}: {
  reviews: MonthlyReview[];
  selectedMonth: string | null;
  onSelectMonth: (month: string) => void;
}) {
  const chronological = [...reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  if (chronological.length === 0) {
    return null;
  }

  const activeMonth =
    hoveredMonth ??
    selectedMonth ??
    chronological[chronological.length - 1].review_month;
  const activeReview =
    chronological.find((r) => r.review_month === activeMonth) ??
    chronological[chronological.length - 1];

  const width = 660;
  const height = 196;
  const padX = 44;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const xAt = (idx: number) =>
    chronological.length === 1
      ? padX + plotW / 2
      : padX + (idx / (chronological.length - 1)) * plotW;

  const yAt = (score: number) => padTop + ((5 - score) / 4) * plotH;

  const buildPolyline = (getter: (r: MonthlyReview) => number) =>
    chronological.map((r, i) => `${xAt(i)},${yAt(getter(r))}`).join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Score Progression Across Dimensions
          </h2>
          <p className="text-xs text-slate-500">
            Hover or click any month node ({formatShortMonth(chronological[0].review_month)} –{' '}
            {formatShortMonth(chronological[chronological.length - 1].review_month)}) to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F2942]" aria-hidden="true" />
            Output Quality
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0E7490]" aria-hidden="true" />
            Attendance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
            Teamwork
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/75 px-3.5 py-2 text-xs">
        <span className="font-semibold text-slate-900">
          {formatMonthLabel(activeReview.review_month)}
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span className="text-slate-700">
            Output: <strong>{activeReview.output_quality}/5</strong>
          </span>
          <span className="text-[#0E7490]">
            Attendance: <strong>{activeReview.attendance}/5</strong>
          </span>
          <span className="text-emerald-700">
            Teamwork: <strong>{activeReview.teamwork}/5</strong>
          </span>
          <span className="rounded bg-[#0F2942] px-2 py-0.5 text-[11px] font-semibold text-white">
            Avg {Number(activeReview.overall_score).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full min-w-[320px]"
          role="img"
          aria-label="Interactive line chart of monthly scores for Output Quality, Attendance, and Teamwork"
        >
          {[1, 2, 3, 4, 5].map((tick) => {
            const y = yAt(tick);
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 3 ? '4 4' : undefined}
                />
                <text
                  x={padX - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748B"
                  fontFamily="monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {chronological.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="#0F2942"
                strokeWidth="2.6"
                points={buildPolyline((r) => r.output_quality)}
              />
              <polyline
                fill="none"
                stroke="#0E7490"
                strokeWidth="2.3"
                strokeDasharray="6 3"
                points={buildPolyline((r) => r.attendance)}
              />
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.3"
                points={buildPolyline((r) => r.teamwork)}
              />
            </>
          )}

          {chronological.map((rev, i) => {
            const cx = xAt(i);
            const isActive = rev.review_month === activeReview.review_month;
            return (
              <g
                key={rev.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredMonth(rev.review_month)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() => onSelectMonth(rev.review_month)}
              >
                {isActive && (
                  <line
                    x1={cx}
                    x2={cx}
                    y1={padTop - 4}
                    y2={height - padBottom + 4}
                    stroke="#0E7490"
                    strokeOpacity="0.25"
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={cx}
                  cy={yAt(rev.output_quality)}
                  r={isActive ? '5.5' : '4'}
                  fill="#0F2942"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={yAt(rev.attendance)}
                  r={isActive ? '5' : '3.8'}
                  fill="#0E7490"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={yAt(rev.teamwork)}
                  r={isActive ? '5' : '3.8'}
                  fill="#059669"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <rect
                  x={cx - 24}
                  y={padTop}
                  width="48"
                  height={plotH + padBottom}
                  fill="transparent"
                />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isActive ? '700' : '400'}
                  fill={isActive ? '#0E7490' : '#475569'}
                  fontFamily="monospace"
                >
                  {formatShortMonth(rev.review_month)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
