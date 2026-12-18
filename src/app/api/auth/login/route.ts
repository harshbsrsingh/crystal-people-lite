import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-response';
import { findUserByEmail, findUserById } from '@/lib/roster';
import { SESSION_COOKIE_NAME, toPublicUser } from '@/lib/session';
import { loginSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = parsed.userId
      ? findUserById(parsed.userId)
      : parsed.email
        ? findUserByEmail(parsed.email)
        : undefined;

    if (!user) {
      return NextResponse.json(
        { error: 'User not found in the Crystal Group directory.' },
        { status: 401 }
      );
    }

    if (parsed.passcode !== undefined && parsed.passcode.trim() !== user.passcode) {
      return NextResponse.json(
        { error: 'Incorrect passcode. Demo passcode is 1234.' },
        { status: 401 }
      );
    }

    const publicUser = toPublicUser(user);
    const response = NextResponse.json({ user: publicUser });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      JSON.stringify({ userId: user.id }),
      {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    return response;
  } catch (error) {
    return handleApiError(error, 'Failed to sign in.');
  }
}
