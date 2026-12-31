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
  Sun,
  Table2,
  TrendingDown,
  Wallet,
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
import CopyCell, { formatINR } from './components/CopyCell.jsx';
import UploadView from './components/UploadView.jsx';
import GuideTab from './components/GuideTab.jsx';
import SettingsModal from './components/SettingsModal.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'gstr3b', label: 'GSTR-3B Draft', icon: Layers },
  { id: 'b2cs', label: 'GSTR-1 B2CS', icon: Table2 },
  { id: 'hsn', label: 'HSN (T12)', icon: Package },
  { id: 'eco', label: 'ECO (T14a)', icon: Building2 },
  { id: 'json', label: 'JSON Preview', icon: FileJson },
  { id: 'guide', label: 'Auto-Submit Guide', icon: BookOpen },
];

export default function App() {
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
  const [rawData, setRawData] = useState(null); // { meesho, amazon }
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [supplyFilter, setSupplyFilter] = useState('ALL');
  const [copiedJson, setCopiedJson] = useState(false);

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

      // Validate immediately before leaving upload view
      analyzeGstData({ meesho, amazon, config });
      setRawData({ meesho, amazon });
      setActiveTab('overview');
      setSearch('');
      setSupplyFilter('ALL');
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

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(gstr1JsonString);
      setCopiedJson(true);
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
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0b0f19] dark:text-slate-100 transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-15">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-sm">
              GS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">GST Filing Studio</span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  v2.0
                </span>
              </div>
              {result && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {result.meta.supplierName} • <span className="font-mono">{result.meta.sellerGstin}</span> • {result.meta.periodLabel}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {result && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setRawData(null);
                    setError('');
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> New Upload
                </button>
                <button
                  type="button"
                  onClick={() => downloadExcelWorkbook(result)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Excel Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadGstr1Json(result)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 shadow-xs cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">GSTR-1 JSON</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              title="Toggle theme"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!result ? (
        <UploadView
          onProcess={handleProcessFiles}
          onLoadSample={handleLoadSample}
          isProcessing={isProcessing}
          error={error}
        />
      ) : (
        <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
          {/* Tab Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
            <nav className="flex items-center gap-1">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                    {t.id === 'overview' && warningCount > 0 && (
                      <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                        {warningCount}
                      </span>
                    )}
                    {active && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => downloadCsv(result)}
              className="hidden lg:inline-flex items-center gap-1.5 pb-2 text-xs font-medium text-slate-500 hover:text-indigo-600 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>

          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  label="Net Taxable Value"
                  value={`₹${formatINR(result.totals.taxable)}`}
                  sub={`Sales ₹${formatINR(result.reconciliation.grossSalesTaxable)} − Returns ₹${formatINR(result.reconciliation.returnsTaxable)}`}
                  accent="indigo"
                />
                <KpiCard
                  label="Total GST Liability"
                  value={`₹${formatINR(result.totals.totalGst)}`}
                  sub={`IGST ₹${formatINR(result.totals.igst)} • C/S ₹${formatINR(result.totals.cgst)} ea`}
                  accent="emerald"
                />
                <KpiCard
                  label={`TCS Credit (${result.meta.tcsRatePercent}%)`}
                  value={`₹${formatINR(result.totals.tcsAmount)}`}
                  sub={
                    result.meta.tcsRatePercent === 0.5
                      ? `Old app showed ₹${formatINR(result.reconciliation.oldTcs1Pct)} (1% bug)`
                      : 'Legacy 1% rate enabled'
                  }
                  icon={Wallet}
                  accent="violet"
                />
                <KpiCard
                  label="Return Rate"
                  value={`${result.reconciliation.returnRatePct.toFixed(1)}%`}
                  sub={`${result.reconciliation.grossSalesCount} sales • ${result.reconciliation.returnsCount} returns`}
                  icon={TrendingDown}
                  accent="amber"
                />
              </div>

              {/* Tax Split Pills */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <SplitBox label="IGST (Inter-State)" value={result.totals.igst} rounded={result.totals.roundedIgst} color="blue" />
                <SplitBox label={`CGST (${result.meta.homeStateName})`} value={result.totals.cgst} rounded={result.totals.roundedCgst} color="teal" />
                <SplitBox label={`SGST (${result.meta.homeStateName})`} value={result.totals.sgst} rounded={result.totals.roundedSgst} color="cyan" />
              </div>

              {/* Audit & Reconciliation Alerts */}
              <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                  <h2 className="text-sm font-semibold">Reconciliation &amp; Audit Checks</h2>
                  <span className="text-xs text-slate-500">
                    Formula vs Meesho Tax diff: <span className="font-mono">₹{result.reconciliation.taxVsFileDiff.toFixed(2)}</span>
                    {' • '}
                    HSN vs B2CS diff: <span className="font-mono">₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}</span>
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.alerts.map((a, idx) => (
                    <AlertRow key={idx} alert={a} />
                  ))}
                </div>
              </div>

              {/* Top States & Rate Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold">Top States by Net Taxable Value</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('b2cs')}
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                    >
                      View all {result.stateSummary.length} states →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {result.stateSummary.slice(0, 8).map((s) => {
                      const pct = Math.max(2, (Math.max(s.taxable, 0) / maxStateTaxable) * 100);
                      return (
                        <div key={s.stateName} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-medium truncate">{s.pos}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  s.supplyType === 'INTRA'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                    : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                                }`}
                              >
                                {s.supplyType}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 tabular-nums shrink-0">
                              <span className="text-slate-500">GST ₹{formatINR(s.totalGst)}</span>
                              <span className="font-semibold w-24 text-right">₹{formatINR(s.taxable)}</span>
                            </div>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                s.supplyType === 'INTRA' ? 'bg-emerald-500' : 'bg-indigo-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col">
                  <h2 className="text-sm font-semibold mb-4">GST Rate Breakdown</h2>
                  <div className="space-y-3 flex-1">
                    {result.rateSummary.map((r) => (
                      <div
                        key={r.rate}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            {r.rate}% GST
                          </span>
                          <span className="text-sm font-bold tabular-nums">₹{formatINR(r.taxable)}</span>
                        </div>
                        <div className="mt-2 flex justify-between text-[11px] text-slate-500 tabular-nums">
                          <span>IGST: ₹{formatINR(r.igst)}</span>
                          <span>CGST/SGST: ₹{formatINR(r.cgst)} ea</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
                    <div className="flex justify-between">
                      <span>Gross Shipping (in taxable)</span>
                      <span className="font-mono">₹{formatINR(result.reconciliation.grossShipping)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Net Invoice Value</span>
                      <span className="font-mono">₹{formatINR(result.reconciliation.netInvoiceExact)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= GSTR-3B TAB ================= */}
          {activeTab === 'gstr3b' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">GSTR-3B Draft — Click any amount to copy</h2>
                  <p className="text-xs text-slate-500">
                    Tip: File GSTR-1 using our JSON export first — GSTR-3B Table 3.1(a) &amp; 3.2 will auto-populate automatically on gst.gov.in!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({ ...c, roundingMode: c.roundingMode === 'rupee' ? '2dp' : 'rupee' }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                >
                  Showing: {config.roundingMode === 'rupee' ? 'Nearest Rupee (₹1)' : 'Exact (2 decimals)'}
                </button>
              </div>

              {/* Table 3.1(a) */}
              <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                  <h3 className="text-sm font-bold">Table 3.1 — Details of Outward Supplies</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-5 py-3">Nature of Supplies</th>
                        <th className="px-4 py-3 text-right">Taxable Value</th>
                        <th className="px-4 py-3 text-right">Integrated Tax (IGST)</th>
                        <th className="px-4 py-3 text-right">Central Tax (CGST)</th>
                        <th className="px-4 py-3 text-right">State/UT Tax (SGST)</th>
                        <th className="px-4 py-3 text-right">Cess</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr>
                        <td className="px-5 py-4 font-medium">
                          (a) Outward taxable supplies (other than zero rated, nil rated &amp; exempted)
                        </td>
                        <td className="px-4 py-4 text-right font-bold">
                          <CopyCell value={result.gstr3b.table31a.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                        </td>
                        <td className="px-4 py-4 text-right font-bold">
                          <CopyCell value={result.gstr3b.table31a.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                        </td>
                        <td className="px-4 py-4 text-right font-bold">
                          <CopyCell value={result.gstr3b.table31a.cgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                        </td>
                        <td className="px-4 py-4 text-right font-bold">
                          <CopyCell value={result.gstr3b.table31a.sgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-400">₹0.00</td>
                      </tr>
                      <tr className="bg-slate-50/40 dark:bg-slate-800/20">
                        <td className="px-5 py-3 text-xs text-slate-500">
                          Table 3.1.1(ii) — Supplies via ECO under Section 9(5)
                        </td>
                        <td colSpan={5} className="px-4 py-3 text-xs text-slate-500">
                          ₹0 — {result.gstr3b.table311ii.note}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Table 3.2 */}
              <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Table 3.2 — Inter-State Supplies to Unregistered Persons</h3>
                  <span className="text-xs text-slate-500">{result.gstr3b.table32.length} states</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-5 py-3">Place of Supply (State/UT)</th>
                        <th className="px-4 py-3 text-right">Total Taxable Value</th>
                        <th className="px-4 py-3 text-right">Amount of Integrated Tax</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {result.gstr3b.table32.map((r) => (
                        <tr key={r.stateCode} className={r.isNegative ? 'bg-rose-50/40 dark:bg-rose-500/5' : ''}>
                          <td className="px-5 py-2.5 font-medium">{r.pos}</td>
                          <td className="px-4 py-2.5 text-right">
                            <CopyCell value={r.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <CopyCell value={r.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-5 py-2.5">
                            {r.isNegative ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                <AlertTriangle className="h-3 w-3" /> Negative — Review
                              </span>
                            ) : (
                              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= GSTR-1 B2CS TAB ================= */}
          {activeTab === 'b2cs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by state or GST rate…"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {['ALL', 'INTRA', 'INTER', 'NEG'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSupplyFilter(f)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                        supplyFilter === f
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {f === 'ALL' ? 'All' : f === 'NEG' ? 'Negative Only' : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3">Place of Supply</th>
                        <th className="px-3 py-3">Type</th>
                        <th className="px-3 py-3 text-right">Rate</th>
                        <th className="px-3 py-3 text-right">Taxable Value</th>
                        <th className="px-3 py-3 text-right">IGST</th>
                        <th className="px-3 py-3 text-right">CGST</th>
                        <th className="px-3 py-3 text-right">SGST</th>
                        <th className="px-3 py-3 text-right">Total GST</th>
                        <th className="px-3 py-3 text-right">TCS ({result.meta.tcsRatePercent}%)</th>
                        <th className="px-3 py-3 text-right">Lines</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredB2cs.map((r, i) => (
                        <tr
                          key={`${r.stateCode}-${r.rate}-${i}`}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                            r.isNegative ? 'bg-rose-50/50 dark:bg-rose-500/5' : ''
                          }`}
                        >
                          <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                            {r.pos}
                            {r.isNegative && (
                              <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                NEG
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                r.supplyType === 'INTRA'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                              }`}
                            >
                              {r.supplyType}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">{r.rate}%</td>
                          <td className="px-3 py-2.5 text-right font-semibold"><CopyCell value={r.taxable} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={r.igst} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={r.cgst} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={r.sgst} /></td>
                          <td className="px-3 py-2.5 text-right font-medium tabular-nums">₹{formatINR(r.totalGst)}</td>
                          <td className="px-3 py-2.5 text-right text-slate-500 tabular-nums">₹{formatINR(r.tcsAmount)}</td>
                          <td className="px-3 py-2.5 text-right text-slate-400 tabular-nums">
                            {r.saleCount}/{r.returnCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-bold">
                      <tr>
                        <td className="px-4 py-3" colSpan={3}>Total ({filteredB2cs.length} rows)</td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.taxable, 0))}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.igst, 0))}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.cgst, 0))}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.sgst, 0))}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.totalGst, 0))}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          ₹{formatINR(filteredB2cs.reduce((s, r) => s + r.tcsAmount, 0))}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= HSN TAB ================= */}
          {activeTab === 'hsn' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">GSTR-1 Table 12 (B2C HSN Summary)</h2>
                  <p className="text-xs text-slate-500">
                    Reconciled against Table 7 B2CS • Variance: ₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3">HSN Code</th>
                        <th className="px-3 py-3">UQC</th>
                        <th className="px-3 py-3 text-right">Net Qty</th>
                        <th className="px-3 py-3 text-right">Rate</th>
                        <th className="px-3 py-3 text-right">Total Value</th>
                        <th className="px-3 py-3 text-right">Taxable Value</th>
                        <th className="px-3 py-3 text-right">IGST</th>
                        <th className="px-3 py-3 text-right">CGST</th>
                        <th className="px-3 py-3 text-right">SGST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {result.hsnSummary.map((h) => (
                        <tr key={`${h.hsn}-${h.rate}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-2.5 font-mono font-semibold">{h.hsn}</td>
                          <td className="px-3 py-2.5">{h.uqc}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{h.qty}</td>
                          <td className="px-3 py-2.5 text-right font-mono">{h.rate}%</td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={h.invoiceValue} /></td>
                          <td className="px-3 py-2.5 text-right font-semibold"><CopyCell value={h.taxable} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={h.igst} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={h.cgst} /></td>
                          <td className="px-3 py-2.5 text-right"><CopyCell value={h.sgst} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= ECO TABLE 14A TAB ================= */}
          {activeTab === 'eco' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold">GSTR-1 Table 14(a) — ECO Supplies (Section 52 TCS)</h2>
                <p className="text-xs text-slate-500">
                  Use these exact totals in Table 14(a) to reconcile with your marketplace&apos;s GSTR-8 TCS credit statement.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {result.ecoSummary.map((e) => (
                  <div
                    key={e.etin}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold">{e.operatorName}</h3>
                        <p className="font-mono text-xs text-slate-500">ETIN: {e.etin}</p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        Section 52 (TCS @ {result.meta.tcsRatePercent}%)
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <p className="text-slate-500 mb-1">Net Supply Value</p>
                        <CopyCell value={e.suppval} className="text-sm font-bold" />
                      </div>
                      <div>
                        <p className="text-slate-500 mb-1">IGST</p>
                        <CopyCell value={e.igst} className="text-sm font-semibold" />
                      </div>
                      <div>
                        <p className="text-slate-500 mb-1">CGST / SGST</p>
                        <span className="font-semibold tabular-nums">₹{formatINR(e.cgst)} / ₹{formatINR(e.sgst)}</span>
                      </div>
                      <div>
                        <p className="text-slate-500 mb-1">Expected TCS Credit</p>
                        <CopyCell value={e.totalTcs} className="text-sm font-bold text-violet-600 dark:text-violet-400" />
                      </div>
                    </div>
                    <p className="mt-3 text-[11px] text-slate-500">
                      TCS Breakup: IGST ₹{formatINR(e.tcsIgst)} • CGST ₹{formatINR(e.tcsCgst)} • SGST ₹{formatINR(e.tcsSgst)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= JSON PREVIEW TAB ================= */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">GSTR-1 Portal JSON Preview</h2>
                  <p className="text-xs text-slate-500">
                    Includes Table 7 (<code className="font-mono">b2cs</code>), Table 12 (<code className="font-mono">hsn_b2c</code>), and Table 14(a) (<code className="font-mono">supeco.clttx</code>). Always validate once in the official GST Offline Tool before submitting.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                  >
                    {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedJson ? 'Copied!' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadGstr1Json(result)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Download JSON
                  </button>
                </div>
              </div>
              <pre className="max-h-[540px] overflow-auto rounded-2xl border border-slate-800 bg-slate-950 p-5 text-[11px] sm:text-xs font-mono text-emerald-300 leading-relaxed">
                {gstr1JsonString}
              </pre>
            </div>
          )}

          {/* ================= GUIDE TAB ================= */}
          {activeTab === 'guide' && <GuideTab result={result} />}
        </main>
      )}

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
    indigo: 'from-indigo-500/10 to-transparent border-indigo-200/70 dark:border-indigo-500/20',
    emerald: 'from-emerald-500/10 to-transparent border-emerald-200/70 dark:border-emerald-500/20',
    violet: 'from-violet-500/10 to-transparent border-violet-200/70 dark:border-violet-500/20',
    amber: 'from-amber-500/10 to-transparent border-amber-200/70 dark:border-amber-500/20',
  };
  return (
    <div className={`rounded-2xl border bg-gradient-to-br bg-white p-4 sm:p-5 dark:bg-slate-900 ${accentMap[accent]}`}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{sub}</p>
    </div>
  );
}

function SplitBox({ label, value, rounded }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-[10px] text-slate-400">Nearest ₹: ₹{rounded.toLocaleString('en-IN')}</p>
      </div>
      <CopyCell value={value} className="text-base font-bold" />
    </div>
  );
}

function AlertRow({ alert }) {
  const styles = {
    error: {
      icon: ShieldAlert,
      cls: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10',
    },
    warning: {
      icon: AlertTriangle,
      cls: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10',
    },
    success: {
      icon: CheckCircle2,
      cls: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10',
    },
    info: {
      icon: Info,
      cls: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10',
    },
  };
  const cfg = styles[alert.level] || styles.info;
  const Icon = cfg.icon;
  return (
    <div className="flex items-start gap-3 px-5 py-3.5">
      <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${cfg.cls}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div>
        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">{alert.title}</p>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{alert.detail}</p>
      </div>
    </div>
  );
}
