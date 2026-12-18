import { afterEach, describe, expect, it } from 'vitest';
import { buildCoachPrompt } from '@/lib/ai';
import {
  buildReviewsCsv,
  computeEmployeeTrend,
  computeOverallScore,
  getInitials,
  summarizeDepartments,
  summarizeTeamMonth,
} from '@/lib/analytics';
import { CRYSTAL_USERS, TEAM_EMPLOYEES } from '@/lib/roster';
import { SEED_REVIEWS } from '@/lib/seed-data';
import { listReviews, upsertMonthlyReview } from '@/lib/supabase';
import { reviewSubmissionSchema } from '@/lib/validation';

describe('Crystal People roster and seed integrity', () => {
  it('contains exactly 20 employees and 1 manager with unique emails', () => {
    expect(TEAM_EMPLOYEES).toHaveLength(20);
    expect(CRYSTAL_USERS.filter((u) => u.role === 'manager')).toHaveLength(1);
    const emails = new Set(CRYSTAL_USERS.map((u) => u.email.toLowerCase()));
    expect(emails.size).toBe(CRYSTAL_USERS.length);
  });

  it('computes team completion counts accurately for Dec 2026', () => {
    const summary = summarizeTeamMonth(TEAM_EMPLOYEES, SEED_REVIEWS, '2026-12');
    expect(summary.totalEmployees).toBe(20);
    expect(summary.reviewedCount + summary.pendingCount).toBe(20);
    expect(summary.reviewedCount).toBe(11);
    expect(summary.pendingCount).toBe(9);
    expect(summary.attentionCount).toBeGreaterThanOrEqual(2);
  });

  it('detects multi-month declining attendance for Priya Sharma (emp-01)', () => {
    const priyaHistory = SEED_REVIEWS.filter((r) => r.employee_id === 'emp-01');
    const trend = computeEmployeeTrend(priyaHistory);
    expect(trend.latestReview?.review_month).toBe('2026-11');
    expect(trend.attentionReason).toContain('Attendance (2/5)');
  });

  it('summarizes all 5 departments and generates clean CSV exports', () => {
    const depts = summarizeDepartments(TEAM_EMPLOYEES, SEED_REVIEWS, '2026-12');
    expect(depts).toHaveLength(5);
    const total = depts.reduce((acc, d) => acc + d.totalEmployees, 0);
    expect(total).toBe(20);

    expect(getInitials('Priya Sharma')).toBe('PS');

    const csv = buildReviewsCsv(TEAM_EMPLOYEES, SEED_REVIEWS, '2026-12');
    const lines = csv.split('\n');
    expect(lines).toHaveLength(21); // header + 20 employees
    expect(lines[0]).toContain('Output Quality');
    expect(csv).toContain('Pending');
    expect(csv).toContain('Reviewed');
  });
});

describe('Review validation and scoring', () => {
  it('computes average overall score to two decimal places', () => {
    expect(computeOverallScore(5, 4, 4)).toBe(4.33);
    expect(computeOverallScore(5, 5, 5)).toBe(5);
  });

  it('rejects out-of-range ratings, invalid months, and blank comments', () => {
    expect(
      reviewSubmissionSchema.safeParse({
        employee_id: 'emp-01',
        review_month: '2026-12',
        output_quality: 6,
        attendance: 4,
        teamwork: 4,
        comment: 'Valid comment text',
      }).success
    ).toBe(false);

    expect(
      reviewSubmissionSchema.safeParse({
        employee_id: 'emp-01',
        review_month: '12-2026',
        output_quality: 4,
        attendance: 4,
        teamwork: 4,
        comment: 'Valid comment text',
      }).success
    ).toBe(false);

    expect(
      reviewSubmissionSchema.safeParse({
        employee_id: 'emp-01',
        review_month: '2026-12',
        output_quality: 4,
        attendance: 4,
        teamwork: 4,
        comment: 'ok',
      }).success
    ).toBe(false);
  });
});

describe('AI prompt grounding and explicit preview persistence', () => {
  const prevDemo = process.env.CRYSTAL_DEMO_STORE;
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  afterEach(() => {
    process.env.CRYSTAL_DEMO_STORE = prevDemo;
    process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
  });

  it('grounds manager coaching prompt with historical review rows', () => {
    const priya = TEAM_EMPLOYEES.find((e) => e.id === 'emp-01')!;
    const priyaHistory = SEED_REVIEWS.filter((r) => r.employee_id === 'emp-01');
    const prompt = buildCoachPrompt({
      employee: priya,
      month: '2026-12',
      scores: { output_quality: 5, attendance: 2, teamwork: 5 },
      draftComment: 'Great job this month.',
      history: priyaHistory,
    });

    expect(prompt).toContain('Priya Sharma');
    expect(prompt).toContain('2026-11');
    expect(prompt).toContain('Attendance=2');
    expect(prompt).toContain('Great job this month.');
  });

  it('persists and updates monthly reviews in preview store when explicitly enabled', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.CRYSTAL_DEMO_STORE = '1';

    const saved = await upsertMonthlyReview(
      {
        employee_id: 'emp-01',
        review_month: '2026-12',
        output_quality: 5,
        attendance: 3,
        teamwork: 5,
        comment: 'Strong output recovery; morning check-in consistency improved.',
        ai_coaching_used: true,
      },
      { id: 'mgr-01', name: 'Vikram Nair' }
    );

    expect(saved.overall_score).toBe(4.33);
    expect(saved.ai_coaching_used).toBe(true);

    const fetched = await listReviews({ employeeId: 'emp-01', month: '2026-12' });
    expect(fetched).toHaveLength(1);
    expect(fetched[0].comment).toContain('Strong output recovery');
  });
});
