import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { computeOverallScore } from './analytics';
import { CRYSTAL_USERS, TEAM_EMPLOYEES, findUserById } from './roster';
import { SEED_REVIEWS } from './seed-data';
import type { EmployeeProfile, MonthlyReview, ReviewSubmissionInput } from './types';

export type DatabaseMode = 'supabase' | 'demo-preview' | 'unconfigured';

export class DatabaseConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConfigurationError';
  }
}

export function getDatabaseMode(): DatabaseMode {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (url && key) return 'supabase';
  if (process.env.CRYSTAL_DEMO_STORE === '1') return 'demo-preview';
  return 'unconfigured';
}

function createServerSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    throw new DatabaseConfigurationError(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Explicit in-memory preview store used ONLY when CRYSTAL_DEMO_STORE=1 is set for offline preview.
const globalForPreview = globalThis as unknown as {
  __crystalPreviewReviews?: MonthlyReview[];
};

function getPreviewStore(): MonthlyReview[] {
  if (!globalForPreview.__crystalPreviewReviews) {
    globalForPreview.__crystalPreviewReviews = SEED_REVIEWS.map((r) => ({ ...r }));
  }
  return globalForPreview.__crystalPreviewReviews;
}

function normalizeReviewRow(row: Record<string, unknown>): MonthlyReview {
  return {
    id: String(row.id),
    employee_id: String(row.employee_id),
    employee_name: String(row.employee_name),
    manager_id: String(row.manager_id),
    manager_name: String(row.manager_name),
    review_month: String(row.review_month),
    output_quality: Number(row.output_quality),
    attendance: Number(row.attendance),
    teamwork: Number(row.teamwork),
    overall_score: Number(row.overall_score),
    comment: String(row.comment),
    ai_coaching_used: Boolean(row.ai_coaching_used),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

async function ensureRosterSeeded(client: SupabaseClient): Promise<void> {
  const { count, error } = await client
    .from('employees')
    .select('id', { count: 'exact', head: true });

  if (error) {
    throw new Error(`Supabase employees query failed: ${error.message}`);
  }

  if ((count ?? 0) === 0) {
    const rows = CRYSTAL_USERS.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      title: u.title,
      department: u.department,
      location: u.location,
    }));
    const { error: upsertError } = await client
      .from('employees')
      .upsert(rows, { onConflict: 'id' });
    if (upsertError) {
      throw new Error(`Failed to initialize employees table: ${upsertError.message}`);
    }
  }
}

export async function listTeamEmployees(): Promise<
  Array<Omit<EmployeeProfile, 'passcode'>>
> {
  const mode = getDatabaseMode();
  if (mode === 'demo-preview') {
    return TEAM_EMPLOYEES.map(({ passcode: _p, ...rest }) => {
      void _p;
      return rest;
    });
  }
  if (mode === 'unconfigured') {
    throw new DatabaseConfigurationError(
      'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
    );
  }

  const client = createServerSupabaseClient();
  const { data, error } = await client
    .from('employees')
    .select('id, name, email, role, title, department, location')
    .eq('role', 'employee')
    .order('id', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch employees from Supabase: ${error.message}`);
  }

  if (!data || data.length === 0) {
    await ensureRosterSeeded(client);
    return TEAM_EMPLOYEES.map(({ passcode: _p, ...rest }) => {
      void _p;
      return rest;
    });
  }

  return data as Array<Omit<EmployeeProfile, 'passcode'>>;
}

export async function listReviews(filters?: {
  employeeId?: string;
  month?: string;
}): Promise<MonthlyReview[]> {
  const mode = getDatabaseMode();
  if (mode === 'demo-preview') {
    let rows = getPreviewStore();
    if (filters?.employeeId) {
      rows = rows.filter((r) => r.employee_id === filters.employeeId);
    }
    if (filters?.month) {
      rows = rows.filter((r) => r.review_month === filters.month);
    }
    return [...rows].sort((a, b) =>
      b.review_month.localeCompare(a.review_month) ||
      b.created_at.localeCompare(a.created_at)
    );
  }
  if (mode === 'unconfigured') {
    throw new DatabaseConfigurationError(
      'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
    );
  }

  const client = createServerSupabaseClient();
  let query = client
    .from('monthly_reviews')
    .select('*')
    .order('review_month', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.employeeId) {
    query = query.eq('employee_id', filters.employeeId);
  }
  if (filters?.month) {
    query = query.eq('review_month', filters.month);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load reviews from Supabase: ${error.message}`);
  }

  return (data ?? []).map((row) => normalizeReviewRow(row as Record<string, unknown>));
}

export async function upsertMonthlyReview(
  input: ReviewSubmissionInput,
  manager: { id: string; name: string }
): Promise<MonthlyReview> {
  const employee = findUserById(input.employee_id);
  if (!employee || employee.role !== 'employee') {
    throw new Error('Selected employee was not found in the Crystal Group roster.');
  }

  const mode = getDatabaseMode();
  if (mode === 'demo-preview') {
    const store = getPreviewStore();
    const now = new Date().toISOString();
    const overall = computeOverallScore(
      input.output_quality,
      input.attendance,
      input.teamwork
    );
    const existingIdx = store.findIndex(
      (r) =>
        r.employee_id === input.employee_id &&
        r.review_month === input.review_month
    );

    if (existingIdx >= 0) {
      const updated: MonthlyReview = {
        ...store[existingIdx],
        manager_id: manager.id,
        manager_name: manager.name,
        output_quality: input.output_quality,
        attendance: input.attendance,
        teamwork: input.teamwork,
        overall_score: overall,
        comment: input.comment.trim(),
        ai_coaching_used: Boolean(input.ai_coaching_used),
        updated_at: now,
      };
      store[existingIdx] = updated;
      return updated;
    }

    const created: MonthlyReview = {
      id: `preview-${Date.now()}`,
      employee_id: employee.id,
      employee_name: employee.name,
      manager_id: manager.id,
      manager_name: manager.name,
      review_month: input.review_month,
      output_quality: input.output_quality,
      attendance: input.attendance,
      teamwork: input.teamwork,
      overall_score: overall,
      comment: input.comment.trim(),
      ai_coaching_used: Boolean(input.ai_coaching_used),
      created_at: now,
      updated_at: now,
    };
    store.unshift(created);
    return created;
  }

  if (mode === 'unconfigured') {
    throw new DatabaseConfigurationError(
      'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
    );
  }

  const client = createServerSupabaseClient();
  await ensureRosterSeeded(client);

  const payload = {
    employee_id: employee.id,
    employee_name: employee.name,
    manager_id: manager.id,
    manager_name: manager.name,
    review_month: input.review_month,
    output_quality: input.output_quality,
    attendance: input.attendance,
    teamwork: input.teamwork,
    comment: input.comment.trim(),
    ai_coaching_used: Boolean(input.ai_coaching_used),
  };

  const { data, error } = await client
    .from('monthly_reviews')
    .upsert(payload, { onConflict: 'employee_id,review_month' })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Failed to save review in Supabase: ${error?.message ?? 'unknown error'}`
    );
  }

  return normalizeReviewRow(data as Record<string, unknown>);
}
