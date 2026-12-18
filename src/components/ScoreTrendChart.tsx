import { formatShortMonth } from '@/lib/analytics';
import type { MonthlyReview } from '@/lib/types';

export function ScoreTrendChart({ reviews }: { reviews: MonthlyReview[] }) {
  const chronological = [...reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );

  if (chronological.length === 0) {
    return null;
  }

  const width = 640;
  const height = 180;
  const padX = 44;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const xAt = (idx: number) =>
    chronological.length === 1
      ? padX + plotW / 2
      : padX + (idx / (chronological.length - 1)) * plotW;

  const yAt = (score: number) =>
    padTop + ((5 - score) / 4) * plotH;

  const buildPolyline = (getter: (r: MonthlyReview) => number) =>
    chronological.map((r, i) => `${xAt(i)},${yAt(getter(r))}`).join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Score Progression Across Dimensions
          </h2>
          <p className="text-xs text-slate-500">
            Monthly ratings (1–5) from {formatShortMonth(chronological[0].review_month)} to{' '}
            {formatShortMonth(chronological[chronological.length - 1].review_month)}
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

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full min-w-[320px]"
          role="img"
          aria-label="Line chart of monthly scores for Output Quality, Attendance, and Teamwork"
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
                strokeWidth="2.5"
                points={buildPolyline((r) => r.output_quality)}
              />
              <polyline
                fill="none"
                stroke="#0E7490"
                strokeWidth="2.2"
                strokeDasharray="6 3"
                points={buildPolyline((r) => r.attendance)}
              />
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.2"
                points={buildPolyline((r) => r.teamwork)}
              />
            </>
          )}

          {chronological.map((rev, i) => {
            const cx = xAt(i);
            return (
              <g key={rev.id}>
                <circle cx={cx} cy={yAt(rev.output_quality)} r="4" fill="#0F2942" />
                <circle cx={cx} cy={yAt(rev.attendance)} r="3.8" fill="#0E7490" />
                <circle cx={cx} cy={yAt(rev.teamwork)} r="3.8" fill="#059669" />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#475569"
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
