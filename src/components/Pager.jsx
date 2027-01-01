import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pager({ page, totalItems, pageSize, onPageChange, label = 'items', className = '' }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1 && totalItems <= pageSize) {
    return (
      <div className={`shrink-0 flex items-center justify-between border-t border-slate-100 px-3 py-1.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400 ${className}`}>
        <span>Showing {totalItems === 0 ? 0 : `1–${totalItems}`} of {totalItems} {label}</span>
        <span className="font-medium text-emerald-600 dark:text-emerald-400">Page 1 / 1</span>
      </div>
    );
  }

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <div
      role="navigation"
      aria-label={`Pagination for ${label}`}
      className={`shrink-0 flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[10px] sm:text-[11px] dark:border-slate-800 dark:bg-slate-800/40 ${className}`}
    >
      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
        {start}–{end} of {totalItems} {label}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <ChevronLeft className="h-3 w-3" /> Prev
        </button>
        <span className="px-1.5 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          Next <ChevronRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
