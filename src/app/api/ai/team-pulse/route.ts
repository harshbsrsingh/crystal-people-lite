import { NextResponse } from 'next/server';
import { generateTeamPulse } from '@/lib/ai';
import { handleApiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/session';
import { listReviews, listTeamEmployees } from '@/lib/supabase';
import { teamPulseRequestSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }
    if (user.role !== 'manager') {
      return NextResponse.json(
        { error: 'Only managers can run Team Pulse analysis.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { review_month } = teamPulseRequestSchema.parse(body);

    const [employees, allReviews] = await Promise.all([
      listTeamEmployees(),
      listReviews(),
    ]);

    const pulse = await generateTeamPulse({
      month: review_month,
      employees,
      allReviews,
    });

    return NextResponse.json({ pulse });
  } catch (error) {
    return handleApiError(error, 'Failed to generate Team Pulse.');
  }
}
