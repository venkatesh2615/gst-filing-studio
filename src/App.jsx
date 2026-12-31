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
  { id: 'gstr3b', label: 'GSTR-3B', icon: Layers },
  { id: 'b2cs', label: 'B2CS (T7)', icon: Table2 },
  { id: 'hsn', label: 'HSN (T12)', icon: Package },
  { id: 'eco', label: 'ECO (T14a)', icon: Building2 },
  { id: 'json', label: 'JSON', icon: FileJson },
  { id: 'guide', label: 'Auto-Submit', icon: BookOpen },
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
  const [rawData, setRawData] = useState(null);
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
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#f6f7f9] text-slate-900 dark:bg-[#0b0f19] dark:text-slate-100 transition-colors">
      {/* Compact Fixed Header */}
      <header className="shrink-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5 h-12 sm:h-13">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-xs shadow-sm">
              GS
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-bold tracking-tight truncate">GST Filing Studio</span>
                <span className="hidden xs:inline-block rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  v2.0
                </span>
              </div>
              {result && (
                <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {result.meta.supplierName} • <span className="font-mono">{result.meta.sellerGstin}</span> • {result.meta.periodLabel}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {result && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setRawData(null);
                    setError('');
                  }}
                  title="New Upload"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadExcelWorkbook(result)}
                  title="Download Excel Draft"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadGstr1Json(result)}
                  title="Download GSTR-1 JSON"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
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
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              title="Toggle theme"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Body fills remaining viewport — ZERO outer scroll */}
      {!result ? (
        <UploadView
          onProcess={handleProcessFiles}
          onLoadSample={handleLoadSample}
          isProcessing={isProcessing}
          error={error}
        />
      ) : (
        <main className="flex-1 min-h-0 flex flex-col mx-auto w-full max-w-[1440px] px-3 sm:px-5 pt-2 pb-3 gap-2.5 overflow-hidden">
          {/* Compact Fixed Tab Bar */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
            <nav className="flex items-center gap-0.5">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 sm:px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                    {t.id === 'overview' && warningCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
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
              className="hidden sm:inline-flex items-center gap-1 pb-1.5 text-[11px] font-medium text-slate-500 hover:text-indigo-600 cursor-pointer shrink-0"
            >
              <Download className="h-3 w-3" /> CSV
            </button>
          </div>

          {/* Active Tab Body (bounded to remaining height!) */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {/* ================= OVERVIEW TAB ================= */}
            {activeTab === 'overview' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-y-auto lg:overflow-hidden">
                {/* KPI Row */}
                <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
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
                    sub={
                      result.meta.tcsRatePercent === 0.5
                        ? `Fixed from ₹${formatINR(result.reconciliation.oldTcs1Pct)} (1% bug)`
                        : 'Legacy 1% rate'
                    }
                    accent="violet"
                  />
                  <KpiCard
                    label="Return Rate"
                    value={`${result.reconciliation.returnRatePct.toFixed(1)}%`}
                    sub={`${result.reconciliation.grossSalesCount} sales • ${result.reconciliation.returnsCount} returns`}
                    accent="amber"
                  />
                </div>

                {/* Tax Split Row */}
                <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <SplitBox label="IGST (Inter-State)" value={result.totals.igst} rounded={result.totals.roundedIgst} />
                  <SplitBox label={`CGST (${result.meta.homeStateName})`} value={result.totals.cgst} rounded={result.totals.roundedCgst} />
                  <SplitBox label={`SGST (${result.meta.homeStateName})`} value={result.totals.sgst} rounded={result.totals.roundedSgst} />
                </div>

                {/* Lower 2-Column Bounded Dashboard Grid */}
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                  {/* Top States (internal scroll only) */}
                  <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col min-h-0 overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-4 py-2 dark:border-slate-800">
                      <h2 className="text-xs font-bold">States by Net Taxable Value ({result.stateSummary.length})</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('b2cs')}
                        className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Full B2CS table →
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2.5 space-y-2">
                      {result.stateSummary.map((s) => {
                        const pct = Math.max(2, (Math.max(s.taxable, 0) / maxStateTaxable) * 100);
                        return (
                          <div key={s.stateName} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-medium truncate">{s.pos}</span>
                                <span
                                  className={`rounded px-1 py-0.5 text-[9px] font-semibold ${
                                    s.supplyType === 'INTRA'
                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                      : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                                  }`}
                                >
                                  {s.supplyType}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5 tabular-nums shrink-0">
                                <span className="text-slate-400">GST ₹{formatINR(s.totalGst)}</span>
                                <span className="font-semibold w-20 text-right">₹{formatINR(s.taxable)}</span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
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

                  {/* Right column: Audit Checks + Rate Breakdown */}
                  <div className="lg:col-span-5 flex flex-col gap-2.5 min-h-0 overflow-hidden">
                    <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden">
                      <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-3.5 py-2 dark:border-slate-800">
                        <h2 className="text-xs font-bold">Audit &amp; Reconciliation</h2>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Tax Δ ₹{result.reconciliation.taxVsFileDiff.toFixed(2)} • HSN Δ ₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {result.alerts.map((a, idx) => (
                          <AlertRow key={idx} alert={a} />
                        ))}
                      </div>
                    </div>

                    <div className="shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between mb-2">
                        <h2 className="text-xs font-bold">Rate Summary</h2>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Ship ₹{formatINR(result.reconciliation.grossShipping)} • Inv ₹{formatINR(result.reconciliation.netInvoiceExact)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {result.rateSummary.map((r) => (
                          <div
                            key={r.rate}
                            className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-800/40"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{r.rate}%</span>
                              <span className="text-xs font-bold tabular-nums">₹{formatINR(r.taxable)}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums truncate">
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

            {/* ================= GSTR-3B TAB ================= */}
            {activeTab === 'gstr3b' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Click any value to copy. Tip: File <strong>GSTR-1 JSON</strong> first so Table 3.1(a) &amp; 3.2 auto-populate on gst.gov.in.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((c) => ({ ...c, roundingMode: c.roundingMode === 'rupee' ? '2dp' : 'rupee' }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                  >
                    Rounding: {config.roundingMode === 'rupee' ? 'Nearest ₹1' : 'Exact 2dp'}
                  </button>
                </div>

                {/* Fixed Table 3.1(a) */}
                <div className="shrink-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                  <div className="border-b border-slate-100 px-4 py-2 dark:border-slate-800 text-xs font-bold">
                    Table 3.1(a) — Outward Taxable Supplies
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/50">
                        <tr>
                          <th className="px-4 py-2">Nature of Supplies</th>
                          <th className="px-3 py-2 text-right">Taxable Value</th>
                          <th className="px-3 py-2 text-right">IGST</th>
                          <th className="px-3 py-2 text-right">CGST</th>
                          <th className="px-3 py-2 text-right">SGST</th>
                          <th className="px-3 py-2 text-right">Cess</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="px-4 py-2.5 font-medium">(a) Outward taxable supplies</td>
                          <td className="px-3 py-2.5 text-right font-bold">
                            <CopyCell value={result.gstr3b.table31a.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">
                            <CopyCell value={result.gstr3b.table31a.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">
                            <CopyCell value={result.gstr3b.table31a.cgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">
                            <CopyCell value={result.gstr3b.table31a.sgst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-400">₹0</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Scrollable Table 3.2 */}
                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden">
                  <div className="shrink-0 border-b border-slate-100 px-4 py-2 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold">Table 3.2 — Inter-State Supplies to Unregistered Persons</span>
                    <span className="text-[11px] text-slate-500">{result.gstr3b.table32.length} states</span>
                  </div>
                  <div className="flex-1 min-h-0 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-slate-800">
                        <tr>
                          <th className="px-4 py-2">Place of Supply</th>
                          <th className="px-3 py-2 text-right">Taxable Value</th>
                          <th className="px-3 py-2 text-right">IGST</th>
                          <th className="px-4 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {result.gstr3b.table32.map((r) => (
                          <tr key={r.stateCode} className={r.isNegative ? 'bg-rose-50/40 dark:bg-rose-500/5' : ''}>
                            <td className="px-4 py-1.5 font-medium">{r.pos}</td>
                            <td className="px-3 py-1.5 text-right">
                              <CopyCell value={r.taxable} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <CopyCell value={r.igst} decimals={config.roundingMode === 'rupee' ? 0 : 2} />
                            </td>
                            <td className="px-4 py-1.5">
                              {r.isNegative ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  <AlertTriangle className="h-3 w-3" /> Negative
                                </span>
                              ) : (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Ready</span>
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
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter state or rate…"
                      className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {['ALL', 'INTRA', 'INTER', 'NEG'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSupplyFilter(f)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer transition ${
                          supplyFilter === f
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {f === 'ALL' ? 'All' : f === 'NEG' ? 'Negative' : f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-slate-800">
                        <tr>
                          <th className="px-3 py-2">Place of Supply</th>
                          <th className="px-2 py-2">Type</th>
                          <th className="px-2 py-2 text-right">Rate</th>
                          <th className="px-2 py-2 text-right">Taxable</th>
                          <th className="px-2 py-2 text-right">IGST</th>
                          <th className="px-2 py-2 text-right">CGST</th>
                          <th className="px-2 py-2 text-right">SGST</th>
                          <th className="px-2 py-2 text-right">GST</th>
                          <th className="px-2 py-2 text-right">TCS</th>
                          <th className="px-3 py-2 text-right">S/R</th>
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
                            <td className="px-3 py-1.5 font-medium whitespace-nowrap">
                              {r.pos}
                              {r.isNegative && (
                                <span className="ml-1.5 rounded bg-rose-100 px-1 py-0.5 text-[9px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  NEG
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1.5">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                                  r.supplyType === 'INTRA'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                    : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                                }`}
                              >
                                {r.supplyType}
                              </span>
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono">{r.rate}%</td>
                            <td className="px-2 py-1.5 text-right font-semibold"><CopyCell value={r.taxable} /></td>
                            <td className="px-2 py-1.5 text-right"><CopyCell value={r.igst} /></td>
                            <td className="px-2 py-1.5 text-right"><CopyCell value={r.cgst} /></td>
                            <td className="px-2 py-1.5 text-right"><CopyCell value={r.sgst} /></td>
                            <td className="px-2 py-1.5 text-right tabular-nums">₹{formatINR(r.totalGst)}</td>
                            <td className="px-2 py-1.5 text-right text-slate-500 tabular-nums">₹{formatINR(r.tcsAmount)}</td>
                            <td className="px-3 py-1.5 text-right text-slate-400 tabular-nums">{r.saleCount}/{r.returnCount}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 z-10 bg-slate-100 dark:bg-slate-800 font-bold">
                        <tr>
                          <td className="px-3 py-2" colSpan={3}>Total ({filteredB2cs.length})</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.taxable, 0))}</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.igst, 0))}</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.cgst, 0))}</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.sgst, 0))}</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.totalGst, 0))}</td>
                          <td className="px-2 py-2 text-right tabular-nums">₹{formatINR(filteredB2cs.reduce((s, r) => s + r.tcsAmount, 0))}</td>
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
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <p className="shrink-0 text-xs text-slate-500">
                  GSTR-1 Table 12 (B2C HSN Summary) • Variance vs B2CS: <span className="font-mono">₹{result.reconciliation.hsnVsB2csDiff.toFixed(2)}</span>
                </p>
                <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-slate-800">
                      <tr>
                        <th className="px-4 py-2">HSN</th>
                        <th className="px-3 py-2">UQC</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Total Value</th>
                        <th className="px-3 py-2 text-right">Taxable</th>
                        <th className="px-3 py-2 text-right">IGST</th>
                        <th className="px-3 py-2 text-right">CGST</th>
                        <th className="px-3 py-2 text-right">SGST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {result.hsnSummary.map((h) => (
                        <tr key={`${h.hsn}-${h.rate}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-2 font-mono font-semibold">{h.hsn}</td>
                          <td className="px-3 py-2">{h.uqc}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{h.qty}</td>
                          <td className="px-3 py-2 text-right font-mono">{h.rate}%</td>
                          <td className="px-3 py-2 text-right"><CopyCell value={h.invoiceValue} /></td>
                          <td className="px-3 py-2 text-right font-semibold"><CopyCell value={h.taxable} /></td>
                          <td className="px-3 py-2 text-right"><CopyCell value={h.igst} /></td>
                          <td className="px-3 py-2 text-right"><CopyCell value={h.cgst} /></td>
                          <td className="px-3 py-2 text-right"><CopyCell value={h.sgst} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ECO TAB ================= */}
            {activeTab === 'eco' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-y-auto">
                <p className="shrink-0 text-xs text-slate-500">
                  GSTR-1 Table 14(a) — Reconcile directly with your marketplace GSTR-8 TCS credit.
                </p>
                {result.ecoSummary.map((e) => (
                  <div
                    key={e.etin}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold">{e.operatorName}</h3>
                        <p className="font-mono text-[11px] text-slate-500">ETIN: {e.etin}</p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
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
                        <CopyCell value={e.igst} className="text-sm font-semibold" />
                      </div>
                      <div>
                        <p className="text-slate-500 mb-0.5">CGST / SGST</p>
                        <span className="font-semibold tabular-nums">₹{formatINR(e.cgst)} / ₹{formatINR(e.sgst)}</span>
                      </div>
                      <div>
                        <p className="text-slate-500 mb-0.5">TCS Credit</p>
                        <CopyCell value={e.totalTcs} className="text-sm font-bold text-violet-600 dark:text-violet-400" />
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500">
                      TCS Breakup: IGST ₹{formatINR(e.tcsIgst)} • CGST ₹{formatINR(e.tcsCgst)} • SGST ₹{formatINR(e.tcsSgst)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* ================= JSON TAB ================= */}
            {activeTab === 'json' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    GSTR-1 JSON (<code className="font-mono">b2cs</code>, <code className="font-mono">hsn_b2c</code>, <code className="font-mono">supeco.clttx</code>) — validate in GST Offline Tool before submitting.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                    >
                      {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedJson ? 'Copied!' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadGstr1Json(result)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </div>
                </div>
                <pre className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-[11px] font-mono text-emerald-300 leading-relaxed">
                  {gstr1JsonString}
                </pre>
              </div>
            )}

            {/* ================= GUIDE TAB ================= */}
            {activeTab === 'guide' && <GuideTab result={result} />}
          </div>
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
    <div className={`rounded-xl border bg-gradient-to-br bg-white px-3.5 py-2.5 dark:bg-slate-900 ${accentMap[accent]}`}>
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-lg sm:text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
    </div>
  );
}

function SplitBox({ label, value, rounded }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
        <p className="text-[9px] text-slate-400">Nearest ₹: ₹{rounded.toLocaleString('en-IN')}</p>
      </div>
      <CopyCell value={value} className="text-sm font-bold shrink-0" />
    </div>
  );
}

function AlertRow({ alert }) {
  const styles = {
    error: { icon: ShieldAlert, cls: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10' },
    warning: { icon: AlertTriangle, cls: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10' },
    success: { icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' },
    info: { icon: Info, cls: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10' },
  };
  const cfg = styles[alert.level] || styles.info;
  const Icon = cfg.icon;
  return (
    <div className="flex items-start gap-2.5 px-3.5 py-2">
      <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${cfg.cls}`}>
        <Icon className="h-3 w-3" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-900 dark:text-white leading-snug">{alert.title}</p>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">{alert.detail}</p>
      </div>
    </div>
  );
}
