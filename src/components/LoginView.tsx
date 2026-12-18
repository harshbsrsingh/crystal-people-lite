'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Database,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { CrystalLogo } from './CrystalLogo';
import { EmployeeAvatar } from './EmployeeAvatar';
import type { PublicUser } from '@/lib/session';

const FEATURED_EMPLOYEE_IDS = ['emp-01', 'emp-05', 'emp-13'];

const EMPLOYEE_NOTES: Record<string, string> = {
  'emp-01': 'Cold Storage · Output rising, Attendance alert',
  'emp-05': 'Fleet & Dispatch · Consistent 5.0 benchmark',
  'emp-13': 'Quality & Compliance · Pending Dec check-in',
};

const DEPARTMENTS = [
  'Cold Storage',
  'Fleet & Dispatch',
  'Refrigeration Eng',
  'Quality & Compliance',
  'Client Operations',
];

export function LoginView({ directory }: { directory: PublicUser[] }) {
  const router = useRouter();
  const managers = directory.filter((u) => u.role === 'manager');
  const employees = directory.filter((u) => u.role === 'employee');
  const featuredEmployees = employees.filter((e) =>
    FEATURED_EMPLOYEE_IDS.includes(e.id)
  );

  const [selectedUserId, setSelectedUserId] = useState(
    managers[0]?.id ?? 'mgr-01'
  );
  const [email, setEmail] = useState(
    managers[0]?.email ?? 'vikram.nair@crystalgroup.in'
  );
  const [passcode, setPasscode] = useState('1234');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(
    payload: { userId?: string; email?: string; passcode?: string },
    tag: string
  ) {
    setError(null);
    setLoadingId(tag);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Unable to sign in.');
        return;
      }
      router.push(data.user.role === 'manager' ? '/manager' : '/employee');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoadingId(null);
    }
  }

  function handleDirectorySelect(userId: string) {
    setSelectedUserId(userId);
    const match = directory.find((u) => u.id === userId);
    if (match) setEmail(match.email);
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <CrystalLogo />
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs">
            <CalendarClock className="h-3.5 w-3.5 text-[#0E7490]" aria-hidden="true" />
            Cycle: December 2026
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs">
            <Database className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            20 Employees · 5 Units
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <section className="space-y-5 lg:col-span-7">
          <div className="relative overflow-hidden rounded-2xl border border-[#0F2942] bg-[#0F2942] p-6 text-white shadow-sm sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, #7dd3fc 1px, transparent 0)',
                backgroundSize: '20px 20px',
              }}
            />
            <div className="relative space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
                Crystal Group · Cold Chain Operations
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Monthly performance check-ins, built for clarity.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-200">
                Score team members 1–5 across Output Quality, Attendance, and
                Teamwork, catch score–comment gaps with AI coaching, and give
                every employee a clear growth timeline.
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {DEPARTMENTS.map((dept) => (
                  <span
                    key={dept}
                    className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-100"
                  >
                    {dept}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
              <CheckCircle2 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
              <div className="mt-2 text-xs font-semibold text-slate-900">
                1–5 Rubric & Matrix
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Score 3 ops dimensions, compare prior deltas, and export CSVs.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
              <Sparkles className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
              <div className="mt-2 text-xs font-semibold text-slate-900">
                AI Alignment Coach
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Flags vague notes or score gaps and synthesizes 20-person trends.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
              <UserCheck className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
              <div className="mt-2 text-xs font-semibold text-slate-900">
                Employee Timeline
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Interactive progression chart, feedback feed, and next-month plan.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              One-Click Role Access
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter either role immediately with pre-seeded Crystal Group check-ins.
            </p>

            <div className="mt-4 space-y-2.5">
              {managers.map((mgr) => (
                <button
                  key={mgr.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => signInAs({ userId: mgr.id }, mgr.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#0F2942] bg-[#0F2942] px-4 py-3 text-left text-white transition hover:bg-[#163859] focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck
                      className="h-5 w-5 shrink-0 text-sky-300"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-sm font-semibold">
                        {mgr.name} — Manager Console
                      </div>
                      <div className="text-xs text-slate-300">
                        {mgr.title} · Manages all 20 employees
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-sky-100">
                    {loadingId === mgr.id ? 'Entering...' : 'Open Console'}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}

              <div className="grid gap-2.5 pt-1 sm:grid-cols-3">
                {featuredEmployees.map((emp) => (
                  <button
                    key={emp.id}
                    type="button"
                    disabled={loadingId !== null}
                    onClick={() => signInAs({ userId: emp.id }, emp.id)}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-[#0E7490]/50 hover:bg-white hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
                  >
                    <div className="flex items-start gap-2.5">
                      <EmployeeAvatar
                        name={emp.name}
                        department={emp.department}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {emp.name}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          {EMPLOYEE_NOTES[emp.id] ?? emp.title}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7490]">
                      {loadingId === emp.id ? 'Signing in...' : 'Employee view'}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_6px_rgba(15,41,66,0.05)] lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
            Sign in with any team account
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Hardcoded Crystal Group directory (1 manager + 20 employees). Demo
            passcode:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
              1234
            </code>
          </p>

          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              signInAs({ email, passcode }, 'form');
            }}
          >
            <div>
              <label
                htmlFor="directory-select"
                className="block text-xs font-medium text-slate-700"
              >
                Quick Pick from Directory (21 accounts)
              </label>
              <div className="relative mt-1.5">
                <select
                  id="directory-select"
                  value={selectedUserId}
                  onChange={(e) => handleDirectorySelect(e.target.value)}
                  className="block w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-8 text-sm text-slate-900 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
                >
                  <optgroup label="Manager">
                    {managers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.title}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Team Members (20)">
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} — {emp.department} ({emp.title})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-slate-700"
              >
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-passcode"
                className="block text-xs font-medium text-slate-700"
              >
                Passcode
              </label>
              <input
                id="login-passcode"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loadingId !== null}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B5F77] focus:outline-none focus:ring-2 focus:ring-[#0E7490] focus:ring-offset-2 disabled:opacity-60"
            >
              {loadingId === 'form' ? 'Signing in...' : 'Sign in to Workspace'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
