import { getInitials } from '@/lib/analytics';

const DEPT_STYLES: Record<string, string> = {
  'Cold Storage': 'bg-sky-100 text-sky-900 border-sky-200',
  'Fleet & Dispatch': 'bg-cyan-100 text-cyan-900 border-cyan-200',
  'Refrigeration Eng': 'bg-indigo-100 text-indigo-900 border-indigo-200',
  'Quality & Compliance': 'bg-emerald-100 text-emerald-900 border-emerald-200',
  'Client Operations': 'bg-amber-100 text-amber-900 border-amber-200',
  'Operations Leadership': 'bg-[#0F2942] text-white border-[#0F2942]',
};

export function EmployeeAvatar({
  name,
  department,
  size = 'md',
}: {
  name: string;
  department: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette =
    DEPT_STYLES[department] ?? 'bg-slate-100 text-slate-800 border-slate-200';
  const dims =
    size === 'sm'
      ? 'h-7 w-7 text-[10px]'
      : size === 'lg'
        ? 'h-11 w-11 text-sm'
        : 'h-9 w-9 text-xs';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-mono font-semibold tracking-tight ${palette} ${dims}`}
    >
      {getInitials(name)}
    </span>
  );
}
