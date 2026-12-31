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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 mb-4">
          <ShieldCheck className="h-3.5 w-3.5" />
          100% Local Processing — Your GST files never leave your computer
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          Draft GST returns in seconds
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
          Drop your <span className="font-semibold text-slate-800 dark:text-slate-200">Meesho ZIP alone</span> — no dummy Amazon file required.
          Get exact CGST/SGST/IGST splits, 0.5% TCS credit, GSTR-3B copy-ready tables, HSN (Table 12), ECO (Table 14a), Excel workbook, and GSTR-1 JSON.
        </p>
      </div>

      {/* Primary Meesho Dropzone */}
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget('meesho');
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => handleDrop('meesho', e)}
          onClick={() => meeshoInputRef.current?.click()}
          className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition ${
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
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <FileArchive className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Drop Meesho GST ZIP here, or click to browse
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Supports <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">gst_XXXXXX_MM_YYYY.zip</code>, legacy ZIPs, or loose <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">tcs_sales.xlsx</code> + <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">tcs_sales_return.xlsx</code>
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500">
                <Upload className="h-3.5 w-3.5" /> Select Meesho File
              </span>
            </>
          ) : (
            <div className="flex flex-col items-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Meesho ready ({meeshoFiles.length} {meeshoFiles.length === 1 ? 'file' : 'files'})
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {meeshoFiles.map((f, idx) => (
                  <span
                    key={`${f.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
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
              <p className="mt-3 text-xs text-slate-500">Click anywhere in the box to replace</p>
            </div>
          )}
        </div>

        {/* Optional Amazon Section */}
        {!showAmazon && amazonFiles.length === 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Selling only on Meesho?</span> You&apos;re all set — Amazon is now 100% optional.
            </div>
            <button
              type="button"
              onClick={() => setShowAmazon(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 shrink-0 ml-3"
            >
              <Plus className="h-3.5 w-3.5" /> Add Amazon (Optional)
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
            className={`cursor-pointer rounded-xl border-2 border-dashed p-5 transition ${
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
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  <Upload className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {amazonFiles.length > 0 ? amazonFiles[0].name : 'Amazon GSTR-1 Report (Optional)'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stale dummy files from previous months are automatically detected &amp; skipped.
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
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                title="Remove Amazon"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
          <button
            type="button"
            disabled={!canRun}
            onClick={() => onProcess(meeshoFiles, amazonFiles)}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold shadow-sm transition ${
              canRun
                ? 'bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
            }`}
          >
            {isProcessing ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Analyzing files…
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
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            Try Sample Data
          </button>
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            title: '0.5% TCS & Exact Math',
            desc: 'Fixes the legacy 1% TCS bug (Notification 15/2024) and eliminates per-row rounding drift.',
          },
          {
            title: 'Auto CGST / SGST / IGST',
            desc: 'Reads your seller GSTIN state code to split intra-state vs inter-state supplies automatically.',
          },
          {
            title: 'GSTR-1 JSON → Auto 3B',
            desc: 'Exports Table 7, Table 12 (HSN), Table 14(a) ECO, and JSON so GSTR-3B auto-populates on gst.gov.in.',
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{f.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
