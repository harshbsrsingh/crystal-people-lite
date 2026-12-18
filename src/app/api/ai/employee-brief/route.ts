import { NextResponse } from 'next/server';
import { generateEmployeeTrajectoryBrief } from '@/lib/ai';
import { handleApiError } from '@/lib/api-response';
import { findUserById } from '@/lib/roster';
import { getSessionUser, toPublicUser } from '@/lib/session';
import { listReviews } from '@/lib/supabase';
import { employeeBriefRequestSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = employeeBriefRequestSchema.parse(body);

    const targetEmployeeId =
      user.role === 'employee' ? user.id : parsed.employee_id || user.id;

    const target = findUserById(targetEmployeeId);
    if (!target || target.role !== 'employee') {
      return NextResponse.json({ error: 'Employee not found.' }, { status: 404 });
    }

    const history = await listReviews({ employeeId: target.id });
    if (history.length === 0) {
      return NextResponse.json(
        { error: 'At least one monthly review is needed to generate a growth brief.' },
        { status: 400 }
      );
    }

    const brief = await generateEmployeeTrajectoryBrief({
      employee: toPublicUser(target),
      history,
    });

    return NextResponse.json({ brief });
  } catch (error) {
    return handleApiError(error, 'Failed to generate growth trajectory brief.');
  }
}
