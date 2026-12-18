import { AlertTriangle, CheckCircle2, MinusCircle, TrendingUp } from 'lucide-react';
import { getScoreTier } from '@/lib/analytics';

const TONE_CLASSES = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  sky: 'bg-sky-50 text-sky-800 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
} as const;

export function ScoreBadge({
  score,
  showLabel = true,
  size = 'sm',
}: {
  score: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}) {
  const tier = getScoreTier(score);
  const Icon =
    tier.tone === 'emerald'
      ? CheckCircle2
      : tier.tone === 'sky'
        ? TrendingUp
        : tier.tone === 'amber'
          ? MinusCircle
          : AlertTriangle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium tabular-nums ${TONE_CLASSES[tier.tone]} ${
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="font-mono font-semibold">{score.toFixed(1)}</span>
      {showLabel && <span className="opacity-85">· {tier.label}</span>}
    </span>
  );
}
