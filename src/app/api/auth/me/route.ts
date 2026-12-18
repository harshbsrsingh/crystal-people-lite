import { NextResponse } from 'next/server';
import { CRYSTAL_USERS } from '@/lib/roster';
import { getSessionUser, toPublicUser } from '@/lib/session';

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    directory: CRYSTAL_USERS.map(toPublicUser),
  });
}
