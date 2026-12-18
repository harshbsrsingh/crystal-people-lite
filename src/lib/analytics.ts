import type { EmployeeProfile, MonthlyReview } from './types';

export interface ScoreTier {
  label: string;
  tone: 'emerald' | 'sky' | 'amber' | 'rose';
}

export function computeOverallScore(
  outputQuality: number,
  attendance: number,
  teamwork: number
): number {
  return Number(((outputQuality + attendance + teamwork) / 3).toFixed(2));
}

export function getScoreTier(score: number): ScoreTier {
  if (score >= 4.5) return { label: 'Exceeding', tone: 'emerald' };
  if (score >= 3.5) return { label: 'Solid', tone: 'sky' };
  if (score >= 2.5) return { label: 'Developing', tone: 'amber' };
  return { label: 'Needs Attention', tone: 'rose' };
}

export function formatMonthLabel(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIdx, 1)));
}

export function formatShortMonth(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIdx, 1)));
}

export function formatReviewTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getPreviousMonth(ym: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return null;
  let year = Number(match[1]);
  let month = Number(match[2]) - 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export interface EmployeeTrendSummary {
  latestReview: MonthlyReview | null;
  previousReview: MonthlyReview | null;
  overallDelta: number | null;
  averageOverall: number | null;
  averagesByDimension: {
    output_quality: number | null;
    attendance: number | null;
    teamwork: number | null;
  };
  trend: 'improving' | 'declining' | 'steady' | 'none';
  attentionReason: string | null;
}

export function computeEmployeeTrend(reviews: MonthlyReview[]): EmployeeTrendSummary {
  if (reviews.length === 0) {
    return {
      latestReview: null,
      previousReview: null,
      overallDelta: null,
      averageOverall: null,
      averagesByDimension: { output_quality: null, attendance: null, teamwork: null },
      trend: 'none',
      attentionReason: null,
    };
  }

  const sorted = [...reviews].sort((a, b) =>
    b.review_month.localeCompare(a.review_month)
  );
  const latest = sorted[0];
  const previous = sorted[1] ?? null;

  const avg = (vals: number[]) =>
    Number((vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(2));

  const averageOverall = avg(sorted.map((r) => Number(r.overall_score)));
  const averagesByDimension = {
    output_quality: avg(sorted.map((r) => r.output_quality)),
    attendance: avg(sorted.map((r) => r.attendance)),
    teamwork: avg(sorted.map((r) => r.teamwork)),
  };

  const overallDelta = previous
    ? Number((Number(latest.overall_score) - Number(previous.overall_score)).toFixed(2))
    : null;

  let trend: 'improving' | 'declining' | 'steady' | 'none' = 'steady';
  if (overallDelta !== null) {
    if (overallDelta >= 0.25) trend = 'improving';
    else if (overallDelta <= -0.25) trend = 'declining';
  }

  // Flag early-warning attention signals
  let attentionReason: string | null = null;
  const lowDims: string[] = [];
  if (latest.output_quality <= 2) lowDims.push(`Output Quality (${latest.output_quality}/5)`);
  if (latest.attendance <= 2) lowDims.push(`Attendance (${latest.attendance}/5)`);
  if (latest.teamwork <= 2) lowDims.push(`Teamwork (${latest.teamwork}/5)`);

  if (lowDims.length > 0) {
    attentionReason = `Low score in ${lowDims.join(', ')} (${formatShortMonth(latest.review_month)})`;
  } else if (sorted.length >= 3) {
    const [m0, m1, m2] = sorted;
    if (m0.attendance < m1.attendance && m1.attendance < m2.attendance) {
      attentionReason = 'Attendance dropped for 2+ consecutive months';
    } else if (m0.teamwork < m1.teamwork && m1.teamwork < m2.teamwork) {
      attentionReason = 'Teamwork dropped for 2+ consecutive months';
    } else if (m0.output_quality < m1.output_quality && m1.output_quality < m2.output_quality) {
      attentionReason = 'Output Quality dropped for 2+ consecutive months';
    }
  }
  if (!attentionReason && overallDelta !== null && overallDelta <= -0.6) {
    attentionReason = `Overall score fell ${Math.abs(overallDelta).toFixed(1)} pts in ${formatShortMonth(latest.review_month)}`;
  }

  return {
    latestReview: latest,
    previousReview: previous,
    overallDelta,
    averageOverall,
    averagesByDimension,
    trend,
    attentionReason,
  };
}

export interface TeamMonthSummary {
  month: string;
  totalEmployees: number;
  reviewedCount: number;
  pendingCount: number;
  teamAverageOverall: number | null;
  dimensionAverages: {
    output_quality: number | null;
    attendance: number | null;
    teamwork: number | null;
  };
  attentionCount: number;
}

export function summarizeTeamMonth(
  employees: Array<Pick<EmployeeProfile, 'id'>>,
  allReviews: MonthlyReview[],
  month: string
): TeamMonthSummary {
  const monthReviews = allReviews.filter((r) => r.review_month === month);
  const reviewedIds = new Set(monthReviews.map((r) => r.employee_id));

  const avg = (vals: number[]) =>
    vals.length === 0
      ? null
      : Number((vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(2));

  let attentionCount = 0;
  for (const emp of employees) {
    const empHistory = allReviews.filter(
      (r) => r.employee_id === emp.id && r.review_month <= month
    );
    if (computeEmployeeTrend(empHistory).attentionReason) {
      attentionCount += 1;
    }
  }

  return {
    month,
    totalEmployees: employees.length,
    reviewedCount: employees.filter((e) => reviewedIds.has(e.id)).length,
    pendingCount: employees.filter((e) => !reviewedIds.has(e.id)).length,
    teamAverageOverall: avg(monthReviews.map((r) => Number(r.overall_score))),
    dimensionAverages: {
      output_quality: avg(monthReviews.map((r) => r.output_quality)),
      attendance: avg(monthReviews.map((r) => r.attendance)),
      teamwork: avg(monthReviews.map((r) => r.teamwork)),
    },
    attentionCount,
  };
}

export interface DepartmentSummary {
  department: string;
  totalEmployees: number;
  reviewedCount: number;
  averageOverall: number | null;
  outputAvg: number | null;
  attendanceAvg: number | null;
  teamworkAvg: number | null;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'CG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function summarizeDepartments(
  employees: Array<Pick<EmployeeProfile, 'id' | 'department'>>,
  allReviews: MonthlyReview[],
  month: string
): DepartmentSummary[] {
  const monthReviewsByEmp = new Map(
    allReviews
      .filter((r) => r.review_month === month)
      .map((r) => [r.employee_id, r])
  );

  const grouped = new Map<string, Array<Pick<EmployeeProfile, 'id' | 'department'>>>();
  for (const emp of employees) {
    const list = grouped.get(emp.department) ?? [];
    list.push(emp);
    grouped.set(emp.department, list);
  }

  const avg = (vals: number[]) =>
    vals.length === 0
      ? null
      : Number((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2));

  return Array.from(grouped.entries()).map(([department, members]) => {
    const revs = members
      .map((m) => monthReviewsByEmp.get(m.id))
      .filter((r): r is MonthlyReview => Boolean(r));
    return {
      department,
      totalEmployees: members.length,
      reviewedCount: revs.length,
      averageOverall: avg(revs.map((r) => Number(r.overall_score))),
      outputAvg: avg(revs.map((r) => r.output_quality)),
      attendanceAvg: avg(revs.map((r) => r.attendance)),
      teamworkAvg: avg(revs.map((r) => r.teamwork)),
    };
  });
}

function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReviewsCsv(
  employees: Array<Pick<EmployeeProfile, 'id' | 'name' | 'department' | 'title' | 'location'>>,
  reviews: MonthlyReview[],
  month: string
): string {
  const byEmp = new Map(
    reviews
      .filter((r) => r.review_month === month)
      .map((r) => [r.employee_id, r])
  );

  const headers = [
    'Employee ID',
    'Name',
    'Department',
    'Title',
    'Location',
    'Month',
    'Status',
    'Output Quality',
    'Attendance',
    'Teamwork',
    'Overall Score',
    'Manager Comment',
    'AI Assisted',
    'Timestamp',
  ];

  const rows = employees.map((emp) => {
    const rev = byEmp.get(emp.id);
    return [
      emp.id,
      emp.name,
      emp.department,
      emp.title,
      emp.location,
      month,
      rev ? 'Reviewed' : 'Pending',
      rev?.output_quality ?? '',
      rev?.attendance ?? '',
      rev?.teamwork ?? '',
      rev ? Number(rev.overall_score).toFixed(2) : '',
      rev?.comment ?? '',
      rev ? (rev.ai_coaching_used ? 'Yes' : 'No') : '',
      rev?.updated_at ?? '',
    ]
      .map(csvEscape)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export const SCORE_RUBRIC = {
  output_quality: {
    label: 'Output Quality',
    description: 'Accuracy, cold-chain compliance, SLA consistency, and rework rate.',
    levels: {
      1: 'Critical gaps or frequent errors',
      2: 'Below standard; needs close review',
      3: 'Meets baseline operational standards',
      4: 'Strong, dependable execution',
      5: 'Benchmark accuracy & zero-defect output',
    },
  },
  attendance: {
    label: 'Attendance',
    description: 'Shift punctuality, handover readiness, and schedule reliability.',
    levels: {
      1: 'Frequent unplanned absences',
      2: 'Repeated late starts or missed handoffs',
      3: 'Generally reliable with minor slips',
      4: 'Consistent & punctual coverage',
      5: '100% reliable; steps in when needed',
    },
  },
  teamwork: {
    label: 'Teamwork',
    description: 'Cross-shift communication, collaboration, and peer support.',
    levels: {
      1: 'Siloed or creates shift friction',
      2: 'Communication gaps impact peers',
      3: 'Cooperative within own shift',
      4: 'Proactive & supportive teammate',
      5: 'Uplifts whole team & mentors peers',
    },
  },
} as const;
