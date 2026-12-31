import { CheckCircle2, ExternalLink, FolderTree, ShieldAlert, Zap } from 'lucide-react';
import { useState } from 'react';

export default function GuideTab({ result }) {
  const [checked, setChecked] = useState({});
  const toggle = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));

  const steps = [
    {
      id: 's1',
      title: '1. Export GSTR-1 JSON',
      badge: 'Zero typing',
      body: 'Click "GSTR-1 JSON" top-right to download GSTR1_<GSTIN>_<MMYYYY>.json (Tables 7, 12 HSN & 14a ECO).',
    },
    {
      id: 's2',
      title: '2. Validate in GST Offline Tool',
      badge: 'Recommended',
      body: 'Open the JSON in the free official GST Offline Tool to confirm no negative state row rejections.',
    },
    {
      id: 's3',
      title: '3. Upload JSON & File GSTR-1',
      badge: 'Auto-fills tables',
      body: 'gst.gov.in → Returns Dashboard → GSTR-1 → Prepare Offline → Upload JSON → verify → File GSTR-1.',
    },
    {
      id: 's4',
      title: '4. Open GSTR-3B (Auto-Populated!)',
      badge: 'No manual entry',
      body: 'Wait a few minutes after filing GSTR-1. Table 3.1(a) & 3.2 automatically pre-fill inside GSTR-3B.',
    },
    {
      id: 's5',
      title: '5. Claim 0.5% TCS & File 3B',
      badge: 'Cash credit',
      body: 'Returns → TDS and TCS Credit Received → accept Meesho 0.5% TCS → offset tax → file with OTP/EVC.',
    },
  ];

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-y-auto lg:overflow-hidden">
      {/* Top Banner */}
      <div className="shrink-0 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white px-4 py-3 dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-slate-900 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Zap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Submit GSTR-3B without manual typing: File GSTR-1 JSON → GSTR-3B auto-populates
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
              Official free flow — no password sharing, no captcha bots, no paid GSP needed.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <a
            href="https://www.gst.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400"
          >
            GST Portal <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.gst.gov.in/download/returns"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400"
          >
            Offline Tool <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Main 2-Column Balanced Area */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Checklist */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Monthly Filing Checklist {result ? `(${result.meta.periodLabel})` : ''}
            </h3>
            <span className="text-[11px] font-medium text-slate-500">
              {Object.values(checked).filter(Boolean).length} / {steps.length} done
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {steps.map((s) => {
              const done = Boolean(checked[s.id]);
              return (
                <div
                  key={s.id}
                  onClick={() => toggle(s.id)}
                  className="flex cursor-pointer items-start gap-3 px-4 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                      done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {done && <CheckCircle2 className="h-3 w-3" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className={`text-xs font-semibold ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                        {s.title}
                      </p>
                      <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {s.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">{s.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side Cards */}
        <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-xs font-bold mb-2">Filing Options Compared</h4>
            <div className="space-y-2 text-[11px]">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 dark:border-emerald-500/30 dark:bg-emerald-500/5">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300">Option 1 • GSTR-1 JSON → Auto 3B ($0, Best)</p>
                <p className="text-slate-600 dark:text-slate-400">Upload JSON once; portal auto-fills GSTR-3B Table 3.1(a) &amp; 3.2.</p>
              </div>
              <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
                <p className="font-semibold">Option 2 • Paid GSP (ClearTax / Zoho / Tally)</p>
                <p className="text-slate-500 dark:text-slate-400">Direct API push via GSTN OTP if you also file heavy B2B/ITC.</p>
              </div>
              <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
                <p className="font-semibold">Option 3 • Click-to-Copy Table 3.1(a) &amp; 3.2</p>
                <p className="text-slate-500 dark:text-slate-400">Click any amount in GSTR-3B Draft to copy cleanly.</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-bold mb-1.5">
              <FolderTree className="h-3.5 w-3.5 text-indigo-500" />
              Clean OneDrive Folder Layout
            </div>
            <pre className="rounded-lg bg-slate-950 p-2.5 text-[10px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
{`GST Filing/2026-11/
├── gst_1019822_11_2026.zip
├── GST_Draft_2026-11.xlsx
├── GSTR1_33..._112026.json
└── filed/ (PDFs)`}
            </pre>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 dark:border-amber-500/30 dark:bg-amber-500/5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              Never share GST passwords/OTPs with unofficial scripts.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
