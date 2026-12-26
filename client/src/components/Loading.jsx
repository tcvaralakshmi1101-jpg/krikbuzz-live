export default function Loading({ label = 'Loading live match data…' }) {
  return <div className="flex items-center gap-3 py-8 text-sm text-slate-400" role="status" aria-live="polite">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-400 border-r-transparent" aria-hidden="true" />{label}
  </div>;
}
