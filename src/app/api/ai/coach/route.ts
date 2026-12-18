import { NextResponse } from 'next/server';
import { coachManagerFeedback } from '@/lib/ai';
import { handleApiError } from '@/lib/api-response';
import { findUserById } from '@/lib/roster';
import { getSessionUser, toPublicUser } from '@/lib/session';
import { listReviews } from '@/lib/supabase';
import { coachRequestSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }
    if (user.role !== 'manager') {
      return NextResponse.json(
        { error: 'Only managers can use the review feedback coach.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const input = coachRequestSchema.parse(body);
    const employee = findUserById(input.employee_id);

    if (!employee || employee.role !== 'employee') {
      return NextResponse.json({ error: 'Employee not found.' }, { status: 404 });
    }

    const allEmployeeReviews = await listReviews({ employeeId: employee.id });
    const priorHistory = allEmployeeReviews.filter(
      (r) => r.review_month < input.review_month
    );

    const coaching = await coachManagerFeedback({
      employee: toPublicUser(employee),
      month: input.review_month,
      scores: {
        output_quality: input.output_quality,
        attendance: input.attendance,
        teamwork: input.teamwork,
      },
      draftComment: input.draft_comment,
      history: priorHistory,
    });

    return NextResponse.json({ coaching });
  } catch (error) {
    return handleApiError(error, 'Failed to generate feedback coaching.');
  }
}
