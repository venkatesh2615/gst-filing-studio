import { CheckCircle2, FileJson, FileSpreadsheet, Layers, Lock, ShieldCheck, Smartphone, Monitor } from 'lucide-react';

/**
 * Rich visual preview card showcasing exact CGST/SGST/IGST, 0.5% TCS & JSON flow.
 */
export function WorkflowPreviewCard() {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4 text-white shadow-xl"
    >
      {/* Subtle decorative radial glows */}
      <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-indigo-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-12 h-36 w-36 rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative space-y-3">
        {/* Mini Window Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            <Lock className="h-2.5 w-2.5" /> In-RAM Only
          </span>
        </div>

        {/* Mini KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-white/8 p-2.5 ring-1 ring-white/10">
            <p className="text-[9px] uppercase tracking-wider text-indigo-200">IGST Inter</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-sky-300">Auto</p>
          </div>
          <div className="rounded-xl bg-white/8 p-2.5 ring-1 ring-white/10">
            <p className="text-[9px] uppercase tracking-wider text-indigo-200">CGST / SGST</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-300">50 / 50</p>
          </div>
          <div className="rounded-xl bg-white/8 p-2.5 ring-1 ring-white/10">
            <p className="text-[9px] uppercase tracking-wider text-indigo-200">TCS Credit</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-violet-300">0.5%</p>
          </div>
        </div>

        {/* Visual Flow Bars */}
        <div className="space-y-1.5 rounded-xl bg-white/5 p-2.5 ring-1 ring-white/10">
          {[
            { label: 'Meesho ZIP', pct: '92%', color: 'bg-indigo-400' },
            { label: 'HSN (T12)', pct: '74%', color: 'bg-emerald-400' },
            { label: 'ECO (T14a)', pct: '61%', color: 'bg-violet-400' },
          ].map((b) => (
            <div key={b.label} className="flex items-center gap-2 text-[10px]">
              <span className="w-16 shrink-0 text-slate-300">{b.label}</span>
              <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full rounded-full ${b.color}`} style={{ width: b.pct }} />
              </div>
              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
            </div>
          ))}
        </div>

        {/* Output Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-emerald-200 ring-1 ring-emerald-400/25">
            <FileSpreadsheet className="h-3 w-3" /> Excel Draft
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/25 px-2 py-1 text-indigo-100 ring-1 ring-indigo-400/30">
            <FileJson className="h-3 w-3" /> GSTR-1 JSON
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 px-2 py-1 text-violet-200 ring-1 ring-violet-400/25">
            <Layers className="h-3 w-3" /> Auto GSTR-3B
          </span>
        </div>

        {/* Multi-platform badge row */}
        <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[10px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <Monitor className="h-3 w-3 text-indigo-300" /> Windows EXE &amp; Web
          </span>
          <span className="inline-flex items-center gap-1">
            <Smartphone className="h-3 w-3 text-emerald-300" /> Android / iOS PWA
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-sky-300" /> Zero Storage
          </span>
        </div>
      </div>
    </div>
  );
}
