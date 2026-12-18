import { redirect } from 'next/navigation';
import { LoginView } from '@/components/LoginView';
import { SetupBanner } from '@/components/SetupBanner';
import { getAIProviderStatus } from '@/lib/ai';
import { CRYSTAL_USERS } from '@/lib/roster';
import { getSessionUser, toPublicUser } from '@/lib/session';
import { getDatabaseMode } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect(user.role === 'manager' ? '/manager' : '/employee');
  }

  const databaseMode = getDatabaseMode();
  const aiStatus = getAIProviderStatus();

  return (
    <div className="flex min-h-full flex-col">
      <SetupBanner databaseMode={databaseMode} aiProvider={aiStatus.provider} />
      <LoginView directory={CRYSTAL_USERS.map(toPublicUser)} />
    </div>
  );
}
