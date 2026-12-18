import { cookies } from 'next/headers';
import { findUserById } from './roster';
import type { EmployeeProfile } from './types';

export const SESSION_COOKIE_NAME = 'crystal_people_session';

export type PublicUser = Omit<EmployeeProfile, 'passcode'>;

export function toPublicUser(user: EmployeeProfile): PublicUser {
  const { passcode: _passcode, ...rest } = user;
  void _passcode;
  return rest;
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { userId?: string };
    if (!parsed.userId) return null;
    const found = findUserById(parsed.userId);
    return found ? toPublicUser(found) : null;
  } catch {
    return null;
  }
}
