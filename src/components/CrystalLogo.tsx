export function CrystalLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F2942] text-white shadow-xs"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 3L4 11.5H8.5L12 7.8L15.5 11.5H20L12 3Z"
            fill="currentColor"
          />
          <path
            d="M12 10.5L4 19H8.5L12 15.3L15.5 19H20L12 10.5Z"
            fill="#38BDF8"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Crystal People
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
              Lite
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            Crystal Group · Cold Chain Ops
          </p>
        </div>
      )}
    </div>
  );
}
