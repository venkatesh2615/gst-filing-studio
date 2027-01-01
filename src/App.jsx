import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  Layers,
  LayoutDashboard,
  Moon,
  Package,
  Search,
  Settings,
  ShieldAlert,
  Smartphone,
  Sun,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  analyzeGstData,
  DEFAULT_CONFIG,
  extractAmazonFiles,
  extractMeeshoFiles,
} from './lib/gstEngine.js';
import {
  buildGstr1Json,
  downloadCsv,
  downloadExcelWorkbook,
  downloadGstr1Json,
} from './lib/exporters.js';
import { buildSampleMeeshoData } from './lib/sampleData.js';
import { usePageSize } from './lib/usePageSize.js';
import CopyCell, { formatINR } from './components/CopyCell.jsx';
import UploadView from './components/UploadView.jsx';
import GuideTab from './components/GuideTab.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import Pager from './components/Pager.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: LayoutDashboard },
  { id: 'gstr3b', label: 'GSTR-3B', short: '3B', icon: Layers },
  { id: 'b2cs', label: 'B2CS (T7)', short: 'B2CS', icon: Table2 },
  { id: 'hsn', label: 'HSN (T12)', short: 'HSN', icon: Package },
  { id: 'eco', label: 'ECO (T14a)', short: 'ECO', icon: Building2 },
  { id: 'json', label: 'JSON', short: 'JSON', icon: FileJson },
  { id: 'guide', label: 'Auto-Submit', short: 'Guide', icon: BookOpen },
];

export default function App() {
  const pageSizes = usePageSize();

  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('gst-studio-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [config, setConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('gst-studio-config');
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rawData, setRawData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [supplyFilter, setSupplyFilter] = useState('ALL');
  const [copiedJson, setCopiedJson] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  // Pagination states (zero scroll on any device!)
  const [statesPage, setStatesPage] = useState(1);
  const [alertsPage, setAlertsPage] = useState(1);
  const [t32Page, setT32Page] = useState(1);
  const [b2csPage, setB2csPage] = useState(1);
  const [hsnPage, setHsnPage] = useState(1);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('gst-studio-theme', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem('gst-studio-config', JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Reset pagination when filter/search changes
  useEffect(() => { setB2csPage(1); }, [search, supplyFilter]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const resetAllPages = () => {
    setStatesPage(1);
    setAlertsPage(1);
    setT32Page(1);
    setB2csPage(1);
    setHsnPage(1);
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') showToast('App installed!');
    setInstallPrompt(null);
  };

  const handleClearMemory = () => {
    setRawData(null);
    setError('');
    setSearch('');
    setSupplyFilter('ALL');
    setActiveTab('overview');
    resetAllPages();
    showToast('Temporary data cleared from memory.');
  };

  const result = useMemo(() => {
    if (!rawData) return null;
    try {
      return analyzeGstData({
        meesho: rawData.meesho,
        amazon: rawData.amazon,
        config,
      });
    } catch (e) {
      setError(e.message || String(e));
      return null;
    }
  }, [rawData, config]);

  const gstr1JsonString = useMemo(() => {
    if (!result) return '';
    return JSON.stringify(buildGstr1Json(result), null, 2);
  }, [result]);

  const handleProcessFiles = async (meeshoFileList, amazonFileList) => {
    setError('');
    setIsProcessing(true);
    try {
      const meeshoInputs = await Promise.all(
        meeshoFileList.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() }))
      );
      const meesho = await extractMeeshoFiles(meeshoInputs);

      let amazon = null;
      if (amazonFileList && amazonFileList.length > 0) {
        const amazonInputs = await Promise.all(
          amazonFileList.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() }))
        );
        amazon = await extractAmazonFiles(amazonInputs);
      }

      const analyzed = analyzeGstData({ meesho, amazon, config });
      setRawData({ meesho, amazon });
      setActiveTab('overview');
      setSearch('');
      setSupplyFilter('ALL');
      resetAllPages();
      showToast(`Draft ready for ${analyzed.meta.periodLabel} (in RAM only).`);
    } catch (e) {
      console.error(e);
      setError(e.message || 'Failed to parse uploaded files.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = () => {
    setError('');
    setRawData({ meesho: buildSampleMeeshoData(), amazon: null });
    setActiveTab('overview');
    resetAllPages();
    showToast('Loaded synthetic sample dataset.');
  };

  const filteredB2cs = useMemo(() => {
    if (!result) return [];
    return result.b2cs.filter((r) => {
      if (supplyFilter === 'INTRA' && r.supplyType !== 'INTRA') return false;
      if (supplyFilter === 'INTER' && r.supplyType !== 'INTER') return false;
      if (supplyFilter === 'NEG' && !r.isNegative) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return r.pos.toLowerCase().includes(q) || String(r.rate).includes(q);
      }
      return true;
    });
  }, [result, search, supplyFilter]);

  const paginate = (items, page, size) => {
    const totalPages = Math.max(1, Math.ceil(items.length / size));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const slice = items.slice((safePage - 1) * size, safePage * size);
    return { slice, safePage };
  };

  const statesPag = result ? paginate(result.stateSummary, statesPage, pageSizes.overviewStates) : { slice: [], safePage: 1 };
  const alertsPag = result ? paginate(result.alerts, alertsPage, pageSizes.overviewAlerts) : { slice: [], safePage: 1 };
  const t32Pag = result ? paginate(result.gstr3b.table32, t32Page, pageSizes.t32Rows) : { slice: [], safePage: 1 };
  const b2csPag = paginate(filteredB2cs, b2csPage, pageSizes.b2csRows);
  const hsnPag = result ? paginate(result.hsnSummary, hsnPage, pageSizes.hsnRows) : { slice: [], safePage: 1 };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(gstr1JsonString);
      setCopiedJson(true);
      showToast('GSTR-1 JSON copied to clipboard.');
      setTimeout(() => setCopiedJson(false), 1600);
    } catch {
      // ignore
    }
  };

  const maxStateTaxable = result
    ? Math.max(...result.stateSummary.map((s) => Math.max(s.taxable, 0)), 1)
    : 1;

  const warningCount = result
    ? result.alerts.filter((a) => a.level === 'warning' || a.level === 'error').length
    : 0;

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#f4f6fb] text-slate-900 dark:bg-[#090d16] dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Compact Fixed Header */}
      <header className="shrink-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5 h-12">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-extrabold text-[11px] shadow-sm shadow-indigo-600/25">
              GS
              <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-bold tracking-tight truncate">GST Filing Studio</span>
                <span className="hidden sm:inline-block rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  v2.4
                </span>
              </div>
              {result && (
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                  {result.meta.supplierName} • <span className="font-mono">{result.meta.sellerGstin}</span> • {result.meta.periodLabel}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                aria-label="Install GST Filing Studio app"
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            {result && (
              <>
                <button
                  type="button"
                  onClick={handleClearMemory}
                  title="Clear temporary data from memory"
                  aria-label="Clear temporary data from memory"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Clear RAM</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearMemory}
                  aria-label="Upload new file"
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> New
                </button>
                <button
                  type="button"
                  onClick={() => downloadExcelWorkbook(result)}
                  aria-label="Download Excel workbook"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadGstr1Json(result)}
                  aria-label="Download GSTR-1 JSON"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">JSON</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open filing settings"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!result ? (
        <main id="main-content" className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <UploadView
            onProcess={handleProcessFiles}
            onLoadSample={handleLoadSample}
            isProcessing={isProcessing}
            error={error}
          />
        </main>
      ) : (
        <main
          id="main-content"
          className="flex-1 min-h-0 flex flex-col mx-auto w-full max-w-[1440px] px-3 sm:px-5 pt-1.5 pb-2 gap-2 overflow-hidden"
        >
          {/* Desktop/Tablet Tab Bar */}
          <div className="hidden md:flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800">
            <nav role="tablist" aria-label="GST Filing sections" className="flex items-center gap-0.5">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    aria-controls={`panel-${t.id}`}
                    onClick={() => setActiveTab(t.id)}
                    className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition cursor-pointer rounded-t-lg ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-500/5'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.label}
                    {t.id === 'overview' && warningCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-1.5 text-[9px] font-bold text-amber-800 dark:bg-amber-500/25 dark:text-amber-300">
                        {warningCount}
                      </span>
                    )}
                    {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => downloadCsv(result)}
              className="inline-flex items-center gap-1 pb-1 text-[11px] font-medium text-slate-600 hover:text-indigo-600 cursor-pointer shrink-0"
            >
              <Download className="h-3 w-3" /> Export CSV
            </button>
          </div>

          {/* Active Tab Panel (zero overflow) */}
          <div id={`panel-${activeTab}`} role="tabpanel" className="flex-1 min-h-0 overflow-hidden">
            {/* ================= OVERVIEW TAB ================= */}
            {activeTab === 'overview' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2">
                  <KpiCard
                    label="Net Taxable Value"
                    value={`₹${formatINR(result.totals.taxable)}`}
                    sub={`Sales ₹${formatINR(result.reconciliation.grossSalesTaxable)} − Ret ₹${formatINR(result.reconciliation.returnsTaxable)}`}
                    accent="indigo"
                  />
                  <KpiCard
                    label="Total GST Liability"
                    value={`₹${formatINR(result.totals.totalGst)}`}
                    sub={`IGST ₹${formatINR(result.totals.igst)} • C/S ₹${formatINR(result.totals.cgst)}`}
                    accent="emerald"
                  />
                  <KpiCard
                    label={`TCS Credit (${result.meta.tcsRatePercent}%)`}
                    value={`₹${formatINR(result.totals.tcsAmount)}`}
                    sub={result.meta.tcsRatePercent === 0.5 ? 'Notif. 15/2024-CT' : 'Pre-Jul 2024 (1%)'}
                    accent="violet"
                  />
                  <KpiCard
                    label="Return Rate"
                    value={`${result.reconciliation.returnRatePct.toFixed(1)}%`}
                    sub={`${result.reconciliation.grossSalesCount} sales • ${result.reconciliation.returnsCount} returns`}
                    accent="amber"
                  />
                </div>

                <div className="shrink-0 hidden sm:grid grid-cols-3 gap-2">
                  <SplitBox label="IGST (Inter-State)" value={result.totals.igst} rounded={result.totals.roundedIgst} tone="sky" />
                  <SplitBox label={`CGST (${result.meta.homeStateName})`} value={result.totals.cgst} rounded={result.totals.roundedCgst} tone="emerald" />
                  <SplitBox label={`SGST (${result.meta.homeStateName})`} value={result.totals.sgst} rounded={result.totals.roundedSgst} tone="teal" />
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2 overflow-hidden">
                  {/* Paginated States Bar Card (ZERO scrollbar!) */}
                  <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col min-h-0 overflow-hidden shadow-2xs">
                    <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-3.5 py-1.5 dark:border-slate-800">
                      <h2 className="text-xs font-bold">States by Net Taxable Value</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('b2cs')}
                        className="text-[10px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Full B2CS →
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-hidden px-3.5 py-2 flex flex-col justify-start gap-2">
                      {statesPag.slice.map((s) => {
                        const pct = Math.max(2, (Math.max(s.taxable, 0) / maxStateTaxable) * 100);
                        return (
                          <div key={s.stateName} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-medium truncate">{s.pos}</span>
                                <span
                                  className={`rounded px-1 text-[8px] font-bold ${
                                    s.supplyType === 'INTRA'
                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                      : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                                  }`}
                                >
                                  {s.supplyType}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 tabular-nums shrink-0 text-[10px]">
                                <span className="hidden sm:inline text-slate-500">GST ₹{formatINR(s.totalGst)}</span>
                                <span className="font-semibold w-18 text-right">₹{formatINR(s.taxable)}</span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  s.supplyType === 'INTRA'
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                    : 'bg-gradient-to-r from-indigo-500 to-sky-400'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <Pager
                      page={statesPag.safePage}
                      totalItems={result.stateSummary.length}
                      pageSize={pageSizes.overviewStates}
                      onPageChange={setStatesPage}
                      label="states"
                    />
                  </div>

                  {/* Paginated Audit + Compact Rate Card */}
                  <div className="hidden lg:flex lg:col-span-5 flex-col gap-2 min-h-0 overflow-hidden">
                    <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs">
                      <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-3 py-1.5 dark:border-slate-800">
                        <h2 className="text-xs font-bold">Audit &amp; Reconciliation</h2>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Δ ₹{result.reconciliation.taxVsFileDiff.toFixed(2)} • HSN Δ ₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex-1 min-h-0 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                        {alertsPag.slice.map((a, idx) => (
                          <AlertRow key={idx} alert={a} />
                        ))}
                      </div>
                      <Pager
                        page={alertsPag.safePage}
                        totalItems={result.alerts.length}
                        pageSize={pageSizes.overviewAlerts}
                        onPageChange={setAlertsPage}
                        label="checks"
                      />
                    </div>

                    <div className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 shadow-2xs">
                      <div className="flex items-center justify-between mb-1.5">
                        <h2 className="text-[11px] font-bold">Rate Summary</h2>
                        <span className="text-[9px] text-slate-500 font-mono">
                          Ship ₹{formatINR(result.reconciliation.grossShipping)} • Inv ₹{formatINR(result.reconciliation.netInvoiceExact)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {result.rateSummary.slice(0, 4).map((r) => (
                          <div key={r.rate} className="rounded-lg border border-indigo-100 bg-indigo-50/40 px-2 py-1 dark:border-indigo-500/20 dark:bg-indigo-500/5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">{r.rate}%</span>
                              <span className="text-[11px] font-bold tabular-nums">₹{formatINR(r.taxable)}</span>
                            </div>
                            <div className="text-[9px] text-slate-500 tabular-nums truncate">
                              I ₹{formatINR(r.igst)} • C/S ₹{formatINR(r.cgst)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= GSTR-3B TAB (Paginated, Zero Scroll!) ================= */}
            {activeTab === 'gstr3b' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    Click any amount to copy. File <strong>GSTR-1 JSON</strong> first for auto-filled 3B.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, roundingMode: c.roundingMode === 'rupee' ? '2dp' : 'rupee' }))}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 cursor-pointer shrink-0"
                  >
                    Rounding: {config.roundingMode === 'rupee' ? 'Nearest ₹1' : 'Exact 2dp'}
                  </button>
                </div>

                <div className="shrink-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden shadow-2xs">
                  <div className="border-b border-slate-100 px-3.5 py-1.5 dark:border-slate-800 text-[11px] font-bold">
                    Table 3.1(a) — Outward Taxable Supplies
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs" aria-label="GSTR-3B Table 3.1a summary">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                        <tr>
                          <th scope="col" className="px-3.5 py-1.5">Nature</th>
                          <th scope="col" className="px-2 py-1.5 text-right">Taxable</th>
                          <th scope="col" className="px-2 py-1.5 text-right">IGST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">CGST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">SGST</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="px-3.5 py-2 font-medium text-[11px]">(a) Outward taxable</td>
                          <td className="px-2 py-2 text-right font-bold"><CopyCell value={result.gstr3b.table31a.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                          <td className="px-2 py-2 text-right font-bold text-sky-700 dark:text-sky-300"><CopyCell value={result.gstr3b.table31a.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                          <td className="px-2 py-2 text-right font-bold text-emerald-700 dark:text-emerald-300"><CopyCell value={result.gstr3b.table31a.cgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                          <td className="px-2 py-2 text-right font-bold text-teal-700 dark:text-teal-300"><CopyCell value={result.gstr3b.table31a.sgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs">
                  <div className="shrink-0 border-b border-slate-100 px-3.5 py-1.5 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold">Table 3.2 — Inter-State Unregistered</span>
                    <span className="text-[10px] text-slate-500">{result.gstr3b.table32.length} states</span>
                  </div>
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden">
                    <table className="w-full text-left text-xs" aria-label="GSTR-3B Table 3.2 state-wise summary">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <tr>
                          <th scope="col" className="px-3.5 py-1.5">Place of Supply</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">Taxable</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">IGST</th>
                          <th scope="col" className="px-3.5 py-1.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {t32Pag.slice.map((r) => (
                          <tr key={r.stateCode} className={r.isNegative ? 'bg-rose-50/50 dark:bg-rose-500/10' : ''}>
                            <td className="px-3.5 py-1 font-medium text-[11px] whitespace-nowrap">{r.pos}</td>
                            <td className="px-2.5 py-1 text-right"><CopyCell value={r.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                            <td className="px-2.5 py-1 text-right"><CopyCell value={r.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} /></td>
                            <td className="px-3.5 py-1">
                              {r.isNegative ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  <AlertTriangle className="h-2.5 w-2.5" /> Negative
                                </span>
                              ) : (
                                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">Ready</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pager
                    page={t32Pag.safePage}
                    totalItems={result.gstr3b.table32.length}
                    pageSize={pageSizes.t32Rows}
                    onPageChange={setT32Page}
                    label="states"
                  />
                </div>
              </div>
            )}

            {/* ================= B2CS TAB (Paginated, Zero Scroll!) ================= */}
            {activeTab === 'b2cs' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[140px] max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <input
                      type="text"
                      aria-label="Filter B2CS rows by state or rate"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter state or rate…"
                      className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex items-center gap-1" role="group" aria-label="Filter by supply type">
                    {['ALL', 'INTRA', 'INTER', 'NEG'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSupplyFilter(f)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                          supplyFilter === f
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {f === 'ALL' ? 'All' : f === 'NEG' ? 'Neg' : f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs">
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden">
                    <table className="w-full text-left text-[11px]" aria-label="GSTR-1 Table 7 B2CS Summary">
                      <thead className="bg-slate-50 text-[9px] uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <tr>
                          <th scope="col" className="px-3 py-1.5">Place of Supply</th>
                          <th scope="col" className="px-2 py-1.5">Type</th>
                          <th scope="col" className="px-2 py-1.5 text-right">Rate</th>
                          <th scope="col" className="px-2 py-1.5 text-right">Taxable</th>
                          <th scope="col" className="px-2 py-1.5 text-right">IGST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">CGST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">SGST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">GST</th>
                          <th scope="col" className="px-2 py-1.5 text-right">TCS</th>
                          <th scope="col" className="px-3 py-1.5 text-right">S/R</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {b2csPag.slice.map((r, i) => (
                          <tr
                            key={`${r.stateCode}-${r.rate}-${i}`}
                            className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                              r.isNegative ? 'bg-rose-50/50 dark:bg-rose-500/10' : ''
                            }`}
                          >
                            <td className="px-3 py-1 font-medium whitespace-nowrap">
                              {r.pos}
                              {r.isNegative && (
                                <span className="ml-1 rounded bg-rose-100 px-1 text-[8px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  NEG
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1">
                              <span
                                className={`rounded px-1 text-[8px] font-bold ${
                                  r.supplyType === 'INTRA'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                    : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                                }`}
                              >
                                {r.supplyType}
                              </span>
                            </td>
                            <td className="px-2 py-1 text-right font-mono">{r.rate}%</td>
                            <td className="px-2 py-1 text-right font-semibold"><CopyCell value={r.taxable} /></td>
                            <td className="px-2 py-1 text-right"><CopyCell value={r.igst} /></td>
                            <td className="px-2 py-1 text-right"><CopyCell value={r.cgst} /></td>
                            <td className="px-2 py-1 text-right"><CopyCell value={r.sgst} /></td>
                            <td className="px-2 py-1 text-right tabular-nums">₹{formatINR(r.totalGst)}</td>
                            <td className="px-2 py-1 text-right text-violet-700 dark:text-violet-300 tabular-nums">₹{formatINR(r.tcsAmount)}</td>
                            <td className="px-3 py-1 text-right text-slate-500 tabular-nums">{r.saleCount}/{r.returnCount}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-100 dark:bg-slate-800 font-bold text-[10px]">
                        <tr>
                          <td className="px-3 py-1.5" colSpan={3}>Total ({filteredB2cs.length})</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.taxable, 0))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.igst, 0))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.cgst, 0))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.sgst, 0))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.totalGst, 0))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.tcsAmount, 0))}</td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <Pager
                    page={b2csPag.safePage}
                    totalItems={filteredB2cs.length}
                    pageSize={pageSizes.b2csRows}
                    onPageChange={setB2csPage}
                    label="rows"
                  />
                </div>
              </div>
            )}

            {/* ================= HSN TAB (Paginated, Zero Scroll!) ================= */}
            {activeTab === 'hsn' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <p className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400">
                  GSTR-1 Table 12 (B2C HSN Summary) • Variance vs B2CS: <span className="font-mono">₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}</span>
                </p>
                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs">
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden">
                    <table className="w-full text-left text-[11px]" aria-label="GSTR-1 Table 12 HSN Summary">
                      <thead className="bg-slate-50 text-[9px] uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <tr>
                          <th scope="col" className="px-3.5 py-1.5">HSN</th>
                          <th scope="col" className="px-2.5 py-1.5">UQC</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">Qty</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">Rate</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">Total Value</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">Taxable</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">IGST</th>
                          <th scope="col" className="px-2.5 py-1.5 text-right">CGST</th>
                          <th scope="col" className="px-3.5 py-1.5 text-right">SGST</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {hsnPag.slice.map((h) => (
                          <tr key={`${h.hsn}-${h.rate}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="px-3.5 py-1.5 font-mono font-semibold">{h.hsn}</td>
                            <td className="px-2.5 py-1.5">{h.uqc}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">{h.qty}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono">{h.rate}%</td>
                            <td className="px-2.5 py-1.5 text-right"><CopyCell value={h.invoiceValue} /></td>
                            <td className="px-2.5 py-1.5 text-right font-semibold"><CopyCell value={h.taxable} /></td>
                            <td className="px-2.5 py-1.5 text-right"><CopyCell value={h.igst} /></td>
                            <td className="px-2.5 py-1.5 text-right"><CopyCell value={h.cgst} /></td>
                            <td className="px-3.5 py-1.5 text-right"><CopyCell value={h.sgst} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pager
                    page={hsnPag.safePage}
                    totalItems={result.hsnSummary.length}
                    pageSize={pageSizes.hsnRows}
                    onPageChange={setHsnPage}
                    label="HSN codes"
                  />
                </div>
              </div>
            )}

            {/* ================= ECO TAB ================= */}
            {activeTab === 'eco' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <p className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400">
                  GSTR-1 Table 14(a) — Reconcile directly with your marketplace GSTR-8 TCS credit.
                </p>
                <div className="space-y-2.5">
                  {result.ecoSummary.map((e) => (
                    <div key={e.etin} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <h3 className="text-sm font-bold">{e.operatorName}</h3>
                          <p className="font-mono text-[11px] text-slate-500">ETIN: {e.etin}</p>
                        </div>
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                          Sec 52 • TCS {result.meta.tcsRatePercent}%
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <p className="text-slate-500 mb-0.5">Net Supply Value</p>
                          <CopyCell value={e.suppval} className="text-sm font-bold" />
                        </div>
                        <div>
                          <p className="text-slate-500 mb-0.5">IGST</p>
                          <CopyCell value={e.igst} className="text-sm font-semibold text-sky-700 dark:text-sky-300" />
                        </div>
                        <div>
                          <p className="text-slate-500 mb-0.5">CGST / SGST</p>
                          <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                            ₹{formatINR(e.cgst)} / ₹{formatINR(e.sgst)}
                          </span>
                        </div>
                        <div>
                          <p className="text-slate-500 mb-0.5">TCS Credit</p>
                          <CopyCell value={e.totalTcs} className="text-sm font-bold text-violet-700 dark:text-violet-300" />
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500">
                        TCS Breakup: IGST ₹{formatINR(e.tcsIgst)} • CGST ₹{formatINR(e.tcsCgst)} • SGST ₹{formatINR(e.tcsSgst)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= JSON TAB ================= */}
            {activeTab === 'json' && (
              <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    GSTR-1 JSON (<code className="font-mono">GST3.2.4</code>) — validate in GST Offline Tool first.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={handleCopyJson} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium dark:border-slate-700 dark:bg-slate-900 cursor-pointer">
                      {copiedJson ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      {copiedJson ? 'Copied!' : 'Copy'}
                    </button>
                    <button type="button" onClick={() => downloadGstr1Json(result)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer">
                      <Download className="h-3 w-3" /> Download
                    </button>
                  </div>
                </div>
                <pre className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-[10px] sm:text-[11px] font-mono text-emerald-300 leading-relaxed">
                  {gstr1JsonString}
                </pre>
              </div>
            )}

            {/* ================= GUIDE TAB ================= */}
            {activeTab === 'guide' && <GuideTab result={result} />}
          </div>
        </main>
      )}

      {/* Mobile Bottom Navigation */}
      {result && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-7 h-12">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  aria-label={t.label}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 text-[8px] font-semibold ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {active && <span className="absolute top-0 left-2 right-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />}
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{t.short}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <div aria-live="polite" className="pointer-events-none fixed bottom-14 md:bottom-4 left-1/2 -translate-x-1/2 z-50">
        {toast && (
          <div className="flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-1.5 text-[11px] font-medium text-white shadow-xl dark:bg-indigo-600">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 dark:text-white shrink-0" />
            {toast}
          </div>
        )}
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={config}
        onChange={setConfig}
        detectedGstin={result?.meta?.sellerGstin}
      />
    </div>
  );
}

function KpiCard({ label, value, sub, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'from-indigo-500/12 via-white to-white border-indigo-200/80 dark:via-slate-900 dark:to-slate-900 dark:border-indigo-500/25',
    emerald: 'from-emerald-500/12 via-white to-white border-emerald-200/80 dark:via-slate-900 dark:to-slate-900 dark:border-emerald-500/25',
    violet: 'from-violet-500/12 via-white to-white border-violet-200/80 dark:via-slate-900 dark:to-slate-900 dark:border-violet-500/25',
    amber: 'from-amber-500/12 via-white to-white border-amber-200/80 dark:via-slate-900 dark:to-slate-900 dark:border-amber-500/25',
  };
  return (
    <div className={`rounded-xl border bg-gradient-to-br px-3 py-2 shadow-2xs ${accentMap[accent]}`}>
      <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 truncate">{label}</p>
      <p className="text-base sm:text-lg font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white leading-tight">
        {value}
      </p>
      <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
    </div>
  );
}

function SplitBox({ label, value, rounded, tone = 'sky' }) {
  const tones = {
    sky: 'border-sky-200/80 bg-sky-50/50 dark:border-sky-500/25 dark:bg-sky-500/8 text-sky-700 dark:text-sky-300',
    emerald: 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/8 text-emerald-700 dark:text-emerald-300',
    teal: 'border-teal-200/80 bg-teal-50/50 dark:border-teal-500/25 dark:bg-teal-500/8 text-teal-700 dark:text-teal-300',
  };
  return (
    <div className={`flex items-center justify-between rounded-lg border px-3 py-1 ${tones[tone]}`}>
      <div className="min-w-0">
        <p className="text-[10px] font-bold truncate">{label}</p>
        <p className="text-[9px] text-slate-500 dark:text-slate-400">Nearest ₹: ₹{rounded.toLocaleString('en-IN')}</p>
      </div>
      <CopyCell value={value} className="text-xs font-extrabold shrink-0" />
    </div>
  );
}

function AlertRow({ alert }) {
  const styles = {
    error: { icon: ShieldAlert, cls: 'text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-500/15' },
    warning: { icon: AlertTriangle, cls: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/15' },
    success: { icon: CheckCircle2, cls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/15' },
    info: { icon: Info, cls: 'text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-500/15' },
  };
  const cfg = styles[alert.level] || styles.info;
  const Icon = cfg.icon;
  return (
    <div className="flex items-start gap-2 px-3 py-1.5">
      <div className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded ${cfg.cls}`}>
        <Icon className="h-2.5 w-2.5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-slate-900 dark:text-white leading-tight truncate">{alert.title}</p>
        <p className="text-[9px] text-slate-500 dark:text-slate-400 leading-tight line-clamp-2">{alert.detail}</p>
      </div>
    </div>
  );
}
