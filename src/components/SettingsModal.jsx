import { useEffect } from 'react';
import { X } from 'lucide-react';
import { GST_STATES } from '../lib/states.js';

export default function SettingsModal({ open, onClose, config, onChange, detectedGstin }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const uniqueStates = [];
  const seen = new Set();
  for (const s of GST_STATES) {
    if (s.code === '28') continue;
    if (!seen.has(s.code)) {
      seen.add(s.code);
      uniqueStates.push(s);
    }
  }

  const update = (patch) => onChange({ ...config, ...patch });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 id="settings-title" className="text-base font-bold text-slate-900 dark:text-white">
            Filing Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm max-h-[70vh] overflow-y-auto">
          <div>
            <label htmlFor="cfg-gstin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Seller GSTIN (auto-detected if blank)
            </label>
            <input
              id="cfg-gstin"
              type="text"
              value={config.sellerGstin}
              onChange={(e) => update({ sellerGstin: e.target.value.toUpperCase() })}
              placeholder={detectedGstin || '33XXXXXXXXXXX1ZX'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-state" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Home State (Intra-state)
              </label>
              <select
                id="cfg-state"
                value={config.homeStateCode}
                onChange={(e) => update({ homeStateCode: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="">Auto from GSTIN</option>
                {uniqueStates.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cfg-tcs" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                TCS Rate (%)
              </label>
              <select
                id="cfg-tcs"
                value={String(config.tcsRatePercent)}
                onChange={(e) => update({ tcsRatePercent: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="0.5">0.5% (Post Jul 10, 2024 — Current)</option>
                <option value="1">1.0% (Pre Jul 10, 2024 — Legacy)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-uqc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Default HSN UQC
              </label>
              <select
                id="cfg-uqc"
                value={config.defaultUqc}
                onChange={(e) => update({ defaultUqc: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="PCS">PCS - Pieces</option>
                <option value="NOS">NOS - Numbers</option>
                <option value="SET">SET - Sets</option>
                <option value="KGS">KGS - Kilograms</option>
                <option value="BOX">BOX - Boxes</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-round" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                GSTR-3B Display Rounding
              </label>
              <select
                id="cfg-round"
                value={config.roundingMode}
                onChange={(e) => update({ roundingMode: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="2dp">Exact (2 decimals)</option>
                <option value="rupee">Nearest Rupee (₹1)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Auto-skip empty or mismatched-period Amazon files
                </p>
                <p className="text-[11px] text-slate-500">
                  Automatically skips optional Amazon reports from a different month when they contain ₹0 sales &amp; 0 B2B invoices.
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.skipDummyAmazon}
                onChange={(e) => update({ skipDummyAmazon: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Include ₹0 rows in B2CS summary
                </p>
                <p className="text-[11px] text-slate-500">
                  Off by default to keep GSTR-1 clean of empty state/rate rows.
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.includeZeroRows}
                onChange={(e) => update({ includeZeroRows: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
          >
            Done &amp; Recalculate
          </button>
        </div>
      </div>
    </div>
  );
}
