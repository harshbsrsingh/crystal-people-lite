import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/session';
import {
  listReviews,
  listTeamEmployees,
  upsertMonthlyReview,
} from '@/lib/supabase';
import { reviewMonthSchema, reviewSubmissionSchema } from '@/lib/validation';

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const rawMonth = searchParams.get('month');
    const month = rawMonth ? reviewMonthSchema.parse(rawMonth) : undefined;

    if (user.role === 'employee') {
      const reviews = await listReviews({ employeeId: user.id, month });
      return NextResponse.json({
        user,
        employees: [user],
        reviews,
      });
    }

    const requestedEmployeeId = searchParams.get('employeeId') || undefined;
    const [employees, reviews] = await Promise.all([
      listTeamEmployees(),
      listReviews({ employeeId: requestedEmployeeId, month }),
    ]);

    return NextResponse.json({
      user,
      employees,
      reviews,
    });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch monthly reviews.');
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }
    if (user.role !== 'manager') {
      return NextResponse.json(
        { error: 'Only managers can submit or edit monthly reviews.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const input = reviewSubmissionSchema.parse(body);
    const saved = await upsertMonthlyReview(input, {
      id: user.id,
      name: user.name,
    });

    return NextResponse.json({ review: saved }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'Failed to save monthly review.');
  }
}
