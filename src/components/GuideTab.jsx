import { CheckCircle2, ExternalLink, FolderTree, ShieldAlert, Zap } from 'lucide-react';
import { useState } from 'react';

export default function GuideTab({ result }) {
  const [checked, setChecked] = useState({});
  const toggle = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));

  const steps = [
    { id: 's1', title: '1. Export GSTR-1 JSON', badge: 'Zero typing', body: 'Download GSTR1_<GSTIN>_<MMYYYY>.json (Tables 7, 12 HSN & 14a ECO).' },
    { id: 's2', title: '2. Validate in Offline Tool', badge: 'Recommended', body: 'Open the JSON in the free official GST Offline Tool before uploading.' },
    { id: 's3', title: '3. Upload & File GSTR-1', badge: 'Auto-fills tables', body: 'gst.gov.in → Returns Dashboard → GSTR-1 → Prepare Offline → Upload → File.' },
    { id: 's4', title: '4. Open GSTR-3B (Auto-Filled!)', badge: 'No manual entry', body: 'Table 3.1(a) & 3.2 auto-populate straight from your filed GSTR-1.' },
    { id: 's5', title: '5. Claim 0.5% TCS & File 3B', badge: 'Cash credit', body: 'Accept Meesho 0.5% TCS credit, offset tax & file with OTP/EVC.' },
  ];

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      <div className="shrink-0 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white px-3.5 py-2 dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-slate-900 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Zap className="h-3.5 w-3.5" />
          </div>
          <p className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white truncate">
            Zero-manual GSTR-3B: File GSTR-1 JSON → GSTR-3B auto-populates
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px]">
          <a href="https://www.gst.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400">
            GST Portal <ExternalLink className="h-2.5 w-2.5" />
          </a>
          <a href="https://www.gst.gov.in/download/returns" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400">
            Offline Tool <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5 overflow-hidden">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 border-b border-slate-100 px-3.5 py-2 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold">Monthly Checklist {result ? `(${result.meta.periodLabel})` : ''}</h3>
            <span className="text-[10px] font-semibold text-slate-500">{Object.values(checked).filter(Boolean).length} / {steps.length}</span>
          </div>
          <div className="flex-1 min-h-0 divide-y divide-slate-100 dark:divide-slate-800 flex flex-col justify-evenly">
            {steps.map((s) => {
              const done = Boolean(checked[s.id]);
              return (
                <div key={s.id} onClick={() => toggle(s.id)} className="flex cursor-pointer items-center gap-2.5 px-3.5 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                    {done && <CheckCircle2 className="h-3 w-3" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-semibold truncate ${done ? 'line-through text-slate-400' : ''}`}>{s.title}</span>
                      <span className="hidden sm:inline rounded-full bg-indigo-50 px-1.5 text-[9px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 shrink-0">{s.badge}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{s.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-5 flex-col gap-2 min-h-0">
          <div className="flex-1 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 space-y-1.5 text-[10px]">
            <h4 className="text-xs font-bold">Filing Options</h4>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5 dark:border-emerald-500/30 dark:bg-emerald-500/5">
              <p className="font-semibold text-emerald-800 dark:text-emerald-300">GSTR-1 JSON → Auto 3B ($0, Best)</p>
              <p className="text-slate-600 dark:text-slate-400">Upload once; portal pre-fills 3B Table 3.1(a) &amp; 3.2.</p>
            </div>
            <div className="rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
              <p className="font-semibold">Paid GSP (ClearTax / Zoho / Tally)</p>
              <p className="text-slate-500">Direct API push if you also file heavy B2B/ITC.</p>
            </div>
            <div className="rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
              <p className="font-semibold">Click-to-Copy GSTR-3B Draft</p>
              <p className="text-slate-500">One-click copy for every cell in Table 3.1(a) &amp; 3.2.</p>
            </div>
          </div>

          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
              <FolderTree className="h-3 w-3 text-indigo-500" /> Clean Folder Layout
            </div>
            <pre className="rounded-lg bg-slate-950 px-2.5 py-2 text-[9px] font-mono text-slate-200 leading-snug">
{`GST Filing/2026-11/
├── gst_XXXXXX_11_2026.zip
├── GST_Draft_2026-11.xlsx
├── GSTR1_..._112026.json
└── filed/ (PDFs)`}
            </pre>
          </div>

          <div className="shrink-0 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-1.5 dark:border-amber-500/30 dark:bg-amber-500/5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-3 w-3 shrink-0" /> Never share GST passwords/OTPs with unofficial scripts.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
