import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { ManagerDashboard } from '@/components/ManagerDashboard';
import { SetupBanner } from '@/components/SetupBanner';
import { getAIProviderStatus } from '@/lib/ai';
import { CRYSTAL_USERS } from '@/lib/roster';
import { getSessionUser, toPublicUser, type PublicUser } from '@/lib/session';
import {
  DatabaseConfigurationError,
  getDatabaseMode,
  listReviews,
  listTeamEmployees,
} from '@/lib/supabase';
import type { MonthlyReview } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ManagerPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }
  if (user.role !== 'manager') {
    redirect('/employee');
  }

  const databaseMode = getDatabaseMode();
  const aiStatus = getAIProviderStatus();

  let employees: PublicUser[] = [];
  let reviews: MonthlyReview[] = [];
  let loadError: string | null = null;

  try {
    [employees, reviews] = await Promise.all([
      listTeamEmployees(),
      listReviews(),
    ]);
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      loadError = error.message;
    } else {
      loadError =
        error instanceof Error
          ? error.message
          : 'Failed to load data from Supabase.';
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
          <div className="rounded-xl border border-rose-200 bg-white p-6 space-y-3">
            <h1 className="text-lg font-semibold text-slate-900">
              Database Connection Required
            </h1>
            <p className="text-sm text-slate-600">{loadError}</p>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs text-slate-600">
              <li>
                Create a free Supabase project and run{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  supabase/schema.sql
                </code>{' '}
                followed by{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  supabase/seed.sql
                </code>
                .
              </li>
              <li>
                Copy{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  .env.example
                </code>{' '}
                to{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  .env.local
                </code>{' '}
                and fill in your Supabase URL &amp; anon key.
              </li>
            </ol>
          </div>
        </main>
      ) : (
        <ManagerDashboard
          key={user.id}
          initialEmployees={employees}
          initialReviews={reviews}
        />
      )}
    </div>
  );
}
