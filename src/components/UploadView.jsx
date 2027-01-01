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
  Lock,
  Trash2,
} from 'lucide-react';
import { WorkflowPreviewCard } from './StudioArt.jsx';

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
    <div className="relative flex-1 min-h-0 overflow-y-auto flex flex-col justify-center">
      {/* Soft Ambient Background Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-500/12" />
        <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute top-1/3 right-10 h-56 w-56 rounded-full bg-violet-400/10 blur-3xl dark:bg-violet-500/10" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* LEFT: Rich Brand Story + Visual Preview */}
          <div className="lg:col-span-5 space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              Temporary RAM Upload — Zero Server Storage
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                GST drafting made{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-emerald-400">
                  effortless
                </span>
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto lg:mx-0">
                Upload your <strong className="text-slate-900 dark:text-white">Meesho GST ZIP</strong> alone, or add <strong className="text-slate-900 dark:text-white">Amazon</strong> as an optional upload.
                Get exact <span className="text-emerald-700 dark:text-emerald-400 font-medium">CGST/SGST</span>,{' '}
                <span className="text-sky-700 dark:text-sky-400 font-medium">IGST</span>,{' '}
                <span className="text-violet-700 dark:text-violet-400 font-medium">0.5% TCS</span>, Excel &amp; GSTR-1 JSON in one click.
              </p>
            </div>

            {/* Hide decorative preview only on very short mobile screens */}
            <div className="hidden sm:block">
              <WorkflowPreviewCard />
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-1 ring-1 ring-slate-200 dark:bg-slate-900/70 dark:ring-slate-800">
                <Lock className="h-3 w-3 text-emerald-500" /> Files auto-wiped on close
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-1 ring-1 ring-slate-200 dark:bg-slate-900/70 dark:ring-slate-800">
                <Trash2 className="h-3 w-3 text-indigo-500" /> Clear RAM anytime
              </span>
            </div>
          </div>

          {/* RIGHT: Elevated Interactive Upload Panel */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 sm:p-6 shadow-xl shadow-indigo-950/5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 space-y-3.5">
              {/* Primary Meesho Dropzone */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload Meesho GST ZIP or Excel files"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    meeshoInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragTarget('meesho');
                }}
                onDragLeave={() => setDragTarget(null)}
                onDrop={(e) => handleDrop('meesho', e)}
                onClick={() => meeshoInputRef.current?.click()}
                className={`relative cursor-pointer rounded-2xl border-2 border-dashed px-5 py-7 sm:py-9 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                  dragTarget === 'meesho'
                    ? 'border-indigo-500 bg-indigo-50/90 scale-[1.01] dark:bg-indigo-500/15'
                    : meeshoFiles.length > 0
                    ? 'border-emerald-400 bg-emerald-50/60 dark:border-emerald-500/60 dark:bg-emerald-500/10'
                    : 'border-indigo-200 bg-gradient-to-b from-indigo-50/40 to-white hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:from-indigo-500/5 dark:to-slate-900 dark:hover:border-indigo-500/70'
                }`}
              >
                <input
                  ref={meeshoInputRef}
                  type="file"
                  multiple
                  accept=".zip,.xlsx,.xls"
                  className="hidden"
                  aria-label="Meesho ZIP or Excel file input"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length) setMeeshoFiles(files);
                    e.target.value = '';
                  }}
                />

                {meeshoFiles.length === 0 ? (
                  <>
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
                      <FileArchive className="h-7 w-7" />
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Drop your Meesho GST ZIP here
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">gst_XXXXXX_MM_YYYY.zip</code>
                      {' '}or loose{' '}
                      <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">tcs_sales.xlsx</code>
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500">
                      <Upload className="h-3.5 w-3.5" /> Browse Meesho File
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    <CheckCircle2 className="h-9 w-9 text-emerald-500 mb-2" />
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      Meesho loaded temporarily in RAM ({meeshoFiles.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                      {meeshoFiles.map((f, idx) => (
                        <span
                          key={`${f.name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-emerald-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-emerald-500/30"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <FileArchive className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="max-w-[200px] truncate">{f.name}</span>
                          <span className="text-slate-400">({(f.size / 1024).toFixed(0)} KB)</span>
                          <button
                            type="button"
                            aria-label={`Remove ${f.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setMeeshoFiles((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            className="ml-0.5 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Amazon Slot */}
              {!showAmazon && amazonFiles.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">Selling on Amazon too?</span> Add your GSTR-1 report as an optional upload.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAmazon(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Amazon
                  </button>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Upload optional Amazon GSTR-1 report"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      amazonInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTarget('amazon');
                  }}
                  onDragLeave={() => setDragTarget(null)}
                  onDrop={(e) => handleDrop('amazon', e)}
                  onClick={() => amazonInputRef.current?.click()}
                  className={`cursor-pointer rounded-xl border-2 border-dashed px-3.5 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    dragTarget === 'amazon'
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-500/10'
                      : amazonFiles.length > 0
                      ? 'border-amber-400 bg-amber-50/50 dark:border-amber-500/50 dark:bg-amber-500/5'
                      : 'border-slate-300 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900/50'
                  }`}
                >
                  <input
                    ref={amazonInputRef}
                    type="file"
                    accept=".zip,.xlsx,.xls"
                    className="hidden"
                    aria-label="Optional Amazon ZIP or Excel file input"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length) setAmazonFiles(files);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                        <Upload className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {amazonFiles.length > 0 ? amazonFiles[0].name : 'Amazon GSTR-1 Report (Optional)'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Merges B2C Small &amp; B2B automatically; empty/mismatched reports are skipped.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove optional Amazon slot"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAmazonFiles([]);
                        setShowAmazon(false);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Primary CTA Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!canRun}
                  onClick={() => onProcess(meeshoFiles, amazonFiles)}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                    canRun
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 cursor-pointer shadow-indigo-600/20'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Analyzing in RAM…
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
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  Try Sample Data
                </button>
              </div>

              {/* Bottom Feature Strip */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                <div className="rounded-lg bg-emerald-50/70 py-2 px-1 dark:bg-emerald-500/10">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Exact GST</p>
                  <p className="text-[10px] text-emerald-700/70 dark:text-emerald-300/70">No drift</p>
                </div>
                <div className="rounded-lg bg-violet-50/70 py-2 px-1 dark:bg-violet-500/10">
                  <p className="text-[11px] font-bold text-violet-700 dark:text-violet-300">0.5% TCS</p>
                  <p className="text-[10px] text-violet-700/70 dark:text-violet-300/70">2024+ rule</p>
                </div>
                <div className="rounded-lg bg-sky-50/70 py-2 px-1 dark:bg-sky-500/10">
                  <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">GSTR-1 JSON</p>
                  <p className="text-[10px] text-sky-700/70 dark:text-sky-300/70">Auto 3B</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
