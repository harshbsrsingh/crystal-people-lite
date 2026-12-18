import { AlertCircle, Database, Sparkles } from 'lucide-react';
import type { AIProviderName } from '@/lib/ai';
import type { DatabaseMode } from '@/lib/supabase';

export function SetupBanner({
  databaseMode,
  aiProvider,
}: {
  databaseMode: DatabaseMode;
  aiProvider: AIProviderName;
}) {
  if (databaseMode === 'supabase' && aiProvider !== 'unconfigured') {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {databaseMode === 'unconfigured' && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Database className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Supabase not configured — set{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{' '}
              and run <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">supabase/schema.sql</code>.
            </span>
          )}
          {databaseMode === 'demo-preview' && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <AlertCircle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Running in Local Preview Store (changes reset on restart). Connect Supabase in{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code> for live Postgres persistence.
            </span>
          )}
          {aiProvider === 'unconfigured' && (
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              AI features need a free{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">GEMINI_API_KEY</code>{' '}
              (or <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">GROQ_API_KEY</code>) in{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
