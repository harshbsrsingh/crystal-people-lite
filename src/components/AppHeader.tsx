'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ChevronDown,
  Database,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { CrystalLogo } from './CrystalLogo';
import type { PublicUser } from '@/lib/session';
import type { DatabaseMode } from '@/lib/supabase';

export function AppHeader({
  user,
  directory,
  databaseMode,
}: {
  user: PublicUser;
  directory: PublicUser[];
  databaseMode: DatabaseMode;
}) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const primaryManager = directory.find((u) => u.role === 'manager');
  const firstEmployee = directory.find((u) => u.role === 'employee');

  async function handleSwitchUser(userId: string) {
    if (!userId || userId === user.id) return;
    setSwitching(true);
    setSwitchError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setSwitchError(err.error ?? 'Could not switch user.');
        setSwitching(false);
        return;
      }
      const data = (await res.json()) as { user: PublicUser };
      router.push(data.user.role === 'manager' ? '/manager' : '/employee');
      router.refresh();
      setSwitching(false);
    } catch {
      setSwitchError('Unable to reach server to switch accounts.');
      setSwitching(false);
    }
  }

  async function handleLogout() {
    setSwitching(true);
    setSwitchError(null);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
      setSwitching(false);
    } catch {
      setSwitchError('Unable to sign out right now.');
      setSwitching(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <CrystalLogo />
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              databaseMode === 'supabase'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : databaseMode === 'demo-preview'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <Database className="h-3 w-3" aria-hidden="true" />
            {databaseMode === 'supabase'
              ? 'Supabase Live'
              : databaseMode === 'demo-preview'
                ? 'Preview Store'
                : 'DB Setup Needed'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            {user.role === 'manager' ? (
              <ShieldCheck
                className="h-4 w-4 text-[#0E7490]"
                aria-hidden="true"
              />
            ) : (
              <User className="h-4 w-4 text-slate-600" aria-hidden="true" />
            )}
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900">
                {user.name}
              </div>
              <div className="text-[11px] text-slate-500">
                {user.role === 'manager' ? 'Manager' : user.department}
              </div>
            </div>
          </div>

          {user.role === 'employee' && primaryManager && (
            <button
              type="button"
              disabled={switching}
              onClick={() => void handleSwitchUser(primaryManager.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F2942] px-3 text-xs font-semibold text-white transition hover:bg-[#163859] focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>Manager Dashboard</span>
            </button>
          )}

          {user.role === 'manager' && firstEmployee && (
            <button
              type="button"
              disabled={switching}
              onClick={() => void handleSwitchUser(firstEmployee.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0E7490] disabled:opacity-60"
            >
              <User className="h-3.5 w-3.5 text-[#0E7490]" aria-hidden="true" />
              <span className="hidden md:inline">Employee View</span>
            </button>
          )}

          <div className="relative flex items-center">
            <label htmlFor="quick-role-switch" className="sr-only">
              Switch demo user
            </label>
            <ArrowLeftRight
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <select
              id="quick-role-switch"
              aria-label="Switch active demo user"
              value={user.id}
              disabled={switching}
              onChange={(e) => void handleSwitchUser(e.target.value)}
              className="h-9 max-w-[165px] appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20 sm:max-w-[215px]"
            >
              <optgroup label="Manager">
                {directory
                  .filter((u) => u.role === 'manager')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Manager)
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Employees (20)">
                {directory
                  .filter((u) => u.role === 'employee')
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} · {emp.department}
                    </option>
                  ))}
              </optgroup>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            aria-label="Sign out"
            disabled={switching}
            onClick={() => void handleLogout()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      {switchError && (
        <div
          role="alert"
          className="border-t border-rose-200 bg-rose-50 px-4 py-1.5 text-center text-xs font-medium text-rose-800"
        >
          {switchError}
        </div>
      )}
    </header>
  );
}
