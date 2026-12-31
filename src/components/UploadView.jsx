import { useRef, useState } from 'react';
import {
  FileArchive,
  ShieldCheck,
  Sparkles,
  Upload,
  CheckCircle2,
  X,
  ArrowRight,
  AlertCircle,
  Plus,
} from 'lucide-react';

export default function UploadView({ onProcess, onLoadSample, isProcessing, error }) {
  const [meeshoFiles, setMeeshoFiles] = useState([]);
  const [amazonFiles, setAmazonFiles] = useState([]);
  const [showAmazon, setShowAmazon] = useState(false);
  const [dragTarget, setDragTarget] = useState(null);
  const meeshoInputRef = useRef(null);
  const amazonInputRef = useRef(null);

  const handleDrop = (target, e) => {
    e.preventDefault();
    setDragTarget(null);
    const dropped = Array.from(e.dataTransfer.files || []).filter(
      (f) => /\.(zip|xlsx|xls)$/i.test(f.name)
    );
    if (!dropped.length) return;
    if (target === 'meesho') setMeeshoFiles(dropped);
    else {
      setShowAmazon(true);
      setAmazonFiles(dropped);
    }
  };

  const canRun = meeshoFiles.length > 0 && !isProcessing;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-center">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col gap-4 sm:gap-5">
        {/* Compact Hero */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 mb-2.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% Local Processing — Zero Server Upload
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Draft GST returns in seconds
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Drop your <span className="font-semibold text-slate-800 dark:text-slate-200">Meesho ZIP alone</span> — no dummy Amazon file needed.
            Exact CGST/SGST/IGST, 0.5% TCS, GSTR-3B tables, HSN, Excel &amp; GSTR-1 JSON.
          </p>
        </div>

        {/* Upload Area */}
        <div className="space-y-2.5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('meesho');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => handleDrop('meesho', e)}
            onClick={() => meeshoInputRef.current?.click()}
            className={`relative cursor-pointer rounded-2xl border-2 border-dashed px-6 py-6 sm:py-8 text-center transition ${
              dragTarget === 'meesho'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                : meeshoFiles.length > 0
                ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-500/50 dark:bg-emerald-500/5'
                : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-indigo-500/60'
            }`}
          >
            <input
              ref={meeshoInputRef}
              type="file"
              multiple
              accept=".zip,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length) setMeeshoFiles(files);
                e.target.value = '';
              }}
            />

            {meeshoFiles.length === 0 ? (
              <>
                <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <FileArchive className="h-6 w-6" />
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  Drop Meesho GST ZIP here, or click to browse
                </p>
                <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  Supports <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">gst_XXXXXX_MM_YYYY.zip</code>, legacy ZIPs, or loose <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">tcs_sales.xlsx</code> + <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">tcs_sales_return.xlsx</code>
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500">
                  <Upload className="h-3.5 w-3.5" /> Select Meesho File
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  Meesho ready ({meeshoFiles.length} {meeshoFiles.length === 1 ? 'file' : 'files'})
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {meeshoFiles.map((f, idx) => (
                    <span
                      key={`${f.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <FileArchive className="h-3.5 w-3.5 text-emerald-600" />
                      {f.name}
                      <span className="text-slate-400">({(f.size / 1024).toFixed(0)} KB)</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMeeshoFiles((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="ml-1 text-slate-400 hover:text-rose-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Click box to replace</p>
              </div>
            )}
          </div>

          {/* Optional Amazon Bar */}
          {!showAmazon && amazonFiles.length === 0 ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Selling only on Meesho?</span> You&apos;re set — Amazon is optional.
              </div>
              <button
                type="button"
                onClick={() => setShowAmazon(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 shrink-0 ml-3 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Amazon
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget('amazon');
              }}
              onDragLeave={() => setDragTarget(null)}
              onDrop={(e) => handleDrop('amazon', e)}
              onClick={() => amazonInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-3 transition ${
                dragTarget === 'amazon'
                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-500/10'
                  : amazonFiles.length > 0
                  ? 'border-amber-400 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-500/5'
                  : 'border-slate-300 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900/50'
              }`}
            >
              <input
                ref={amazonInputRef}
                type="file"
                accept=".zip,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length) setAmazonFiles(files);
                  e.target.value = '';
                }}
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {amazonFiles.length > 0 ? amazonFiles[0].name : 'Amazon GSTR-1 Report (Optional)'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Stale dummy files are auto-detected &amp; skipped.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAmazonFiles([]);
                    setShowAmazon(false);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                  title="Remove Amazon"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={!canRun}
              onClick={() => onProcess(meeshoFiles, amazonFiles)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs sm:text-sm font-semibold shadow-sm transition ${
                canRun
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
              }`}
            >
              {isProcessing ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Analyzing…
                </>
              ) : (
                <>
                  Generate GST Draft
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Try Sample Data
            </button>
          </div>
        </div>

        {/* Feature Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              title: '0.5% TCS & Exact Math',
              desc: 'Fixes legacy 1% TCS bug (Notif. 15/2024) and eliminates rounding drift.',
            },
            {
              title: 'Auto CGST / SGST / IGST',
              desc: 'Reads seller GSTIN state code to split intra-state vs inter-state.',
            },
            {
              title: 'GSTR-1 JSON → Auto 3B',
              desc: 'Exports Table 7, 12 (HSN), 14(a) ECO & JSON for auto-filled 3B.',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">{f.title}</h3>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
