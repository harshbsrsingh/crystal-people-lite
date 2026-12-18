import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { EmployeeDashboard } from '@/components/EmployeeDashboard';
import { SetupBanner } from '@/components/SetupBanner';
import { getAIProviderStatus } from '@/lib/ai';
import { CRYSTAL_USERS } from '@/lib/roster';
import { getSessionUser, toPublicUser } from '@/lib/session';
import {
  DatabaseConfigurationError,
  getDatabaseMode,
  listReviews,
} from '@/lib/supabase';
import type { MonthlyReview } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function EmployeePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }
  if (user.role === 'manager') {
    redirect('/manager');
  }

  const databaseMode = getDatabaseMode();
  const aiStatus = getAIProviderStatus();

  let reviews: MonthlyReview[] = [];
  let loadError: string | null = null;

  try {
    reviews = await listReviews({ employeeId: user.id });
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      loadError = error.message;
    } else {
      loadError =
        error instanceof Error
          ? error.message
          : 'Failed to load your check-in history from Supabase.';
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <AppHeader
        user={user}
        directory={CRYSTAL_USERS.map(toPublicUser)}
        databaseMode={databaseMode}
      />
      <SetupBanner databaseMode={databaseMode} aiProvider={aiStatus.provider} />

      {loadError ? (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
          <div className="rounded-xl border border-rose-200 bg-white p-6 space-y-2">
            <h1 className="text-lg font-semibold text-slate-900">
              Database Connection Required
            </h1>
            <p className="text-sm text-slate-600">{loadError}</p>
          </div>
        </main>
      ) : (
        <EmployeeDashboard
          key={user.id}
          employee={user}
          initialReviews={reviews}
        />
      )}
    </div>
  );
}
