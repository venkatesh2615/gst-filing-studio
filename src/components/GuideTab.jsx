import { CheckCircle2, ExternalLink, FolderTree, Lightbulb, ShieldAlert, Zap } from 'lucide-react';
import { useState } from 'react';

export default function GuideTab({ result }) {
  const [checked, setChecked] = useState({});
  const toggle = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));

  const steps = [
    {
      id: 's1',
      title: 'Step 1 — Export GSTR-1 JSON from this app',
      badge: 'Zero manual typing',
      body: 'Click "GSTR-1 JSON" at the top right. This creates GSTR1_<GSTIN>_<MMYYYY>.json with Table 7 (B2CS), Table 12 (HSN B2C), and Table 14(a) (Meesho ECO Sec 52).',
    },
    {
      id: 's2',
      title: 'Step 2 — Validate once in the free GST Offline Tool (Recommended)',
      badge: 'Prevents portal rejections',
      body: 'Open India\'s official GST Returns Offline Tool → Open Downloaded JSON File → check if any state row is negative (like returns > sales) or flagged. Re-generate if needed.',
    },
    {
      id: 's3',
      title: 'Step 3 — Upload JSON directly to GSTR-1 on gst.gov.in',
      badge: 'Auto-fills all tables',
      body: 'Login to gst.gov.in → Services → Returns → Returns Dashboard → select month → GSTR-1 "PREPARE OFFLINE" → Upload JSON. Wait ~1–5 minutes and verify Table 7, Table 12, and Table 14(a) match this studio.',
    },
    {
      id: 's4',
      title: 'Step 4 — Open GSTR-3B (it auto-populates from GSTR-1!)',
      badge: 'No manual entry needed',
      body: 'Once GSTR-1 is FILED, wait a few minutes and open GSTR-3B. The GST portal AUTOMATICALLY pre-fills Table 3.1(a) (Taxable Value, IGST, CGST, SGST) AND Table 3.2 (Inter-state unregistered supplies) from your filed GSTR-1!',
    },
    {
      id: 's5',
      title: 'Step 5 — Accept TCS Credit (0.5%) & Offset Liability',
      badge: 'Cash ledger credit',
      body: 'Go to Services → Returns → TDS and TCS Credit Received → accept Meesho\'s 0.5% TCS credit (matches the TCS Credit number in our Overview tab) → use Electronic Credit/Cash Ledger to pay any remaining tax and file GSTR-3B with EVC/OTP.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Big Insight Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6 dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              How to submit GSTR-3B without manual typing
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              The GST Portal does <strong>not</strong> offer a free public JSON upload button directly for GSTR-3B —
              instead, the official zero-manual way is: <strong>upload GSTR-1 via JSON → file GSTR-1 → GSTR-3B automatically fills Table 3.1(a) and Table 3.2 for you!</strong>
              {' '}You only click <em>Confirm → Proceed to Payment → File with OTP</em>.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Checklist */}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Monthly Filing Workflow {result ? `(${result.meta.periodLabel})` : ''}
          </h3>
          <span className="text-xs text-slate-500">
            {Object.values(checked).filter(Boolean).length} / {steps.length} done
          </span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {steps.map((s) => {
            const done = Boolean(checked[s.id]);
            return (
              <div
                key={s.id}
                onClick={() => toggle(s.id)}
                className="flex cursor-pointer items-start gap-3.5 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                    done
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-sm font-semibold ${
                        done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {s.title}
                    </p>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {s.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Automation Options Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Option 1 • Recommended ($0)
          </div>
          <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
            GSTR-1 JSON Upload → Auto 3B
          </h4>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Use this app&apos;s JSON export on <strong>gst.gov.in</strong> → GSTR-1 Prepare Offline. GSTR-3B automatically pulls Table 3.1(a) &amp; 3.2 from filed GSTR-1. Free forever, zero credentials shared.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Option 2 • One-Click Paid GSP
          </div>
          <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
            ClearTax / Masters India / Zoho / Tally
          </h4>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Paid GSP/ASP tools connect via authorized GSTN APIs (with OTP) to push both GSTR-1 and GSTR-3B directly. Best only if you also file heavy purchase ITC / B2B invoices every month.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Option 3 • Browser Fast-Copy
          </div>
          <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
            Click-to-Copy Table 3.1(a) &amp; 3.2
          </h4>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            If you ever want to adjust a negative state row or cross-check GSTR-3B manually, every single number in our <strong>GSTR-3B Draft</strong> tab copies to your clipboard on click.
          </p>
        </div>
      </div>

      {/* Warning & Clean Folder Organization */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-500/30 dark:bg-amber-500/5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300 mb-2">
            <ShieldAlert className="h-4 w-4" />
            Important: Avoid direct browser bots / password sharing
          </div>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
            Never hand your GST portal password or captcha/OTP to unofficial scrapers or scripts. Always use either the official <strong>GSTR-1 JSON offline upload</strong> or an authorized GSTN GSP provider.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-2">
            <FolderTree className="h-4 w-4 text-indigo-500" />
            Recommended OneDrive Folder Structure
          </div>
          <pre className="rounded-lg bg-slate-950 p-3 text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
{`OneDrive/GST/GST Filing/
├── 2026-11/
│   ├── gst_1019822_11_2026.zip     (raw Meesho)
│   ├── GST_Draft_2026-11_....xlsx  (single draft)
│   ├── GSTR1_33..._112026.json     (portal upload)
│   └── filed/                      (GSTR-1 & 3B PDFs)`}
          </pre>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            No more nested <code className="font-mono">uploaded_files_20261209...</code> folders or duplicate <code className="font-mono">meesho.zip</code> / <code className="font-mono">amazon.zip</code> copies!
          </p>
        </div>
      </div>

      {/* Portal Quick Links */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Official links:
        </span>
        <a
          href="https://www.gst.gov.in/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
        >
          GST Portal <ExternalLink className="h-3 w-3" />
        </a>
        <a
          href="https://www.gst.gov.in/download/returns"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
        >
          GST Offline Tool Download <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
