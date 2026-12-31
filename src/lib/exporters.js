import * as XLSX from 'xlsx';
import { round2 } from './gstEngine.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function autoWidth(rows) {
  if (!rows || rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((k) => {
    let max = k.length;
    for (const r of rows) {
      const len = String(r[k] ?? '').length;
      if (len > max) max = len;
    }
    return { wch: Math.min(Math.max(max + 3, 12), 42) };
  });
}

/**
 * Generates a GSTR-1 JSON payload aligned with the official GSTN Returns Offline Tool schema (GST3.2.x):
 * - Root includes required `version` ("GST3.2.4") and `hash` ("hash")
 * - `hsn.hsn_b2c` omits forbidden `val` field (strictly: num, hsn_sc, uqc, qty, rt, txval, iamt, camt, samt, csamt)
 * - `supeco.clttx` includes `flag: "N"`
 * Note: Always validate once in the official GST Offline Tool if the portal rejects a version bump.
 */
export function buildGstr1Json(result) {
  const b2csPayload = result.b2cs
    .filter((r) => Math.abs(r.taxable) >= 0.005)
    .map((r) => {
      const base = {
        sply_ty: r.supplyType,
        rt: round2(r.rate),
        typ: 'OE',
        pos: r.stateCode,
        txval: round2(r.taxable),
        csamt: 0,
      };
      if (r.supplyType === 'INTER') {
        base.iamt = round2(r.igst);
      } else {
        base.camt = round2(r.cgst);
        base.samt = round2(r.sgst);
      }
      return base;
    });

  const hsnB2cPayload = result.hsnSummary.map((h, i) => ({
    num: i + 1,
    hsn_sc: String(h.hsn),
    uqc: h.uqc || 'PCS',
    qty: round2(h.qty),
    rt: round2(h.rate),
    txval: round2(h.taxable),
    iamt: round2(h.igst),
    camt: round2(h.cgst),
    samt: round2(h.sgst),
    csamt: 0,
  }));

  const clttxPayload = result.ecoSummary
    .filter((e) => e.etin && e.etin.length === 15)
    .map((e) => ({
      etin: e.etin,
      suppval: round2(e.suppval),
      igst: round2(e.igst),
      cgst: round2(e.cgst),
      sgst: round2(e.sgst),
      cess: 0,
      flag: 'N',
    }));

  const payload = {
    gstin: result.meta.sellerGstin,
    fp: result.meta.periodCode,
    version: 'GST3.2.4',
    hash: 'hash',
    b2cs: b2csPayload,
    hsn: {
      hsn_b2c: hsnB2cPayload,
    },
  };

  if (clttxPayload.length > 0) {
    payload.supeco = {
      clttx: clttxPayload,
    };
  }

  return payload;
}

export function downloadGstr1Json(result) {
  const payload = buildGstr1Json(result);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const safeGstin = result.meta.sellerGstin.replace(/[^A-Z0-9]/gi, '');
  triggerDownload(blob, `GSTR1_${safeGstin}_${result.meta.periodCode}.json`);
}

export function downloadCsv(result) {
  const headers = [
    'Place Of Supply',
    'State Code',
    'Supply Type',
    'GST Rate (%)',
    'Net Taxable Value',
    'IGST',
    'CGST',
    'SGST',
    'Total GST',
    `TCS (${result.meta.tcsRatePercent}%)`,
    'Meesho Taxable',
    'Amazon Taxable',
    'Sale Lines',
    'Return Lines',
    'Warning',
  ];
  const lines = [headers.join(',')];
  for (const r of result.b2cs) {
    lines.push(
      [
        `"${r.pos}"`,
        r.stateCode,
        r.supplyType,
        r.rate,
        r.taxable.toFixed(2),
        r.igst.toFixed(2),
        r.cgst.toFixed(2),
        r.sgst.toFixed(2),
        r.totalGst.toFixed(2),
        r.tcsAmount.toFixed(2),
        r.meeshoTaxable.toFixed(2),
        r.amazonTaxable.toFixed(2),
        r.saleCount,
        r.returnCount,
        r.isNegative ? '"NEGATIVE_NET"' : '""',
      ].join(',')
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `GST_B2CS_${result.meta.periodIso}.csv`);
}

export function downloadExcelWorkbook(result) {
  const wb = XLSX.utils.book_new();

  // 1. Overview & Audit
  const overviewRows = [
    { Field: 'Supplier Name', Value: result.meta.supplierName },
    { Field: 'Seller GSTIN', Value: result.meta.sellerGstin },
    { Field: 'Home State', Value: `${result.meta.homeStateCode}-${result.meta.homeStateName}` },
    { Field: 'Return Period', Value: `${result.meta.periodLabel} (${result.meta.periodCode})` },
    { Field: 'Source File', Value: result.meta.sourceFileName },
    { Field: 'Amazon Status', Value: result.amazonStatus.provided ? (result.amazonStatus.skippedAsDummy ? 'Skipped (Stale/Dummy ₹0)' : 'Included') : 'Not Uploaded (Meesho-only)' },
    { Field: 'TCS Rate Used (%)', Value: result.meta.tcsRatePercent },
    { Field: 'Gross Sales Lines', Value: result.reconciliation.grossSalesCount },
    { Field: 'Return Lines', Value: result.reconciliation.returnsCount },
    { Field: 'Return Rate (%)', Value: result.reconciliation.returnRatePct },
    { Field: 'Gross Sales Taxable (₹)', Value: result.reconciliation.grossSalesTaxable },
    { Field: 'Returns Taxable (₹)', Value: result.reconciliation.returnsTaxable },
    { Field: 'Net Taxable Value (₹)', Value: result.totals.taxable },
    { Field: 'Total IGST (₹)', Value: result.totals.igst },
    { Field: 'Total CGST (₹)', Value: result.totals.cgst },
    { Field: 'Total SGST (₹)', Value: result.totals.sgst },
    { Field: 'Total GST Liability (₹)', Value: result.totals.totalGst },
    { Field: `Estimated TCS @ ${result.meta.tcsRatePercent}% (₹)`, Value: result.totals.tcsAmount },
    { Field: 'Legacy TCS @ 1% (Old App Error) (₹)', Value: result.reconciliation.oldTcs1Pct },
    { Field: 'Legacy Rounding Drift Prevented (₹)', Value: result.reconciliation.oldRoundingDrift },
    { Field: 'Meesho Tax vs Formula Variance (₹)', Value: result.reconciliation.taxVsFileDiff },
    { Field: 'HSN vs B2CS Taxable Variance (₹)', Value: result.reconciliation.hsnVsB2csDiff },
    { Field: 'Taxable Shipping (Included in Taxable) (₹)', Value: result.reconciliation.grossShipping },
    { Field: 'Generated At', Value: new Date(result.meta.generatedAt).toLocaleString('en-IN') },
  ];
  const wsOverview = XLSX.utils.json_to_sheet(overviewRows);
  wsOverview['!cols'] = autoWidth(overviewRows);
  XLSX.utils.book_append_sheet(wb, wsOverview, 'Overview & Audit');

  // 2. GSTR-3B Draft
  const t31Rows = [
    {
      Section: 'Table 3.1(a) - Exact (2 dp)',
      'Taxable Value': result.gstr3b.table31a.taxable2dp,
      IGST: result.gstr3b.table31a.igst2dp,
      CGST: result.gstr3b.table31a.cgst2dp,
      SGST: result.gstr3b.table31a.sgst2dp,
      Cess: 0,
    },
    {
      Section: 'Table 3.1(a) - Rounded (Nearest ₹)',
      'Taxable Value': result.gstr3b.table31a.taxableRounded,
      IGST: result.gstr3b.table31a.igstRounded,
      CGST: result.gstr3b.table31a.cgstRounded,
      SGST: result.gstr3b.table31a.sgstRounded,
      Cess: 0,
    },
    {
      Section: 'Table 3.1.1(ii) - Sec 9(5) ECO',
      'Taxable Value': 0,
      IGST: 0,
      CGST: 0,
      SGST: 0,
      Cess: 0,
    },
  ];
  const ws3b = XLSX.utils.json_to_sheet(t31Rows);
  const t32SheetData = result.gstr3b.table32.map((r) => ({
    'Place Of Supply': r.pos,
    'Taxable Value (Unregistered)': r.taxable2dp,
    IGST: r.igst2dp,
    Warning: r.isNegative ? 'NEGATIVE - CHECK BEFORE FILING' : '',
  }));
  XLSX.utils.sheet_add_aoa(ws3b, [[''], ['GSTR-3B Table 3.2 — Inter-State Supplies to Unregistered Persons']], { origin: -1 });
  XLSX.utils.sheet_add_json(ws3b, t32SheetData, { origin: -1 });
  ws3b['!cols'] = [{ wch: 36 }, { wch: 24 }, { wch: 16 }, { wch: 30 }, { wch: 14 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws3b, 'GSTR-3B Draft');

  // 3. GSTR-1 B2CS (Table 7)
  const b2csRows = result.b2cs.map((r) => ({
    'Place Of Supply': r.pos,
    'Supply Type': r.supplyType,
    'GST Rate (%)': r.rate,
    'Net Taxable Value': r.taxable,
    IGST: r.igst,
    CGST: r.cgst,
    SGST: r.sgst,
    'Total GST': r.totalGst,
    [`TCS (${result.meta.tcsRatePercent}%)`]: r.tcsAmount,
    'Meesho Taxable': r.meeshoTaxable,
    'Amazon Taxable': r.amazonTaxable,
    'Sale Lines': r.saleCount,
    'Return Lines': r.returnCount,
    Flag: r.isNegative ? 'NEGATIVE NET' : '',
  }));
  const wsB2cs = XLSX.utils.json_to_sheet(b2csRows);
  wsB2cs['!cols'] = autoWidth(b2csRows);
  XLSX.utils.book_append_sheet(wb, wsB2cs, 'GSTR-1 B2CS (T7)');

  // 4. HSN Summary (Table 12)
  const hsnRows = result.hsnSummary.map((h) => ({
    'Sr.': h.num,
    HSN: h.hsn,
    UQC: h.uqc,
    'Total Quantity': h.qty,
    'GST Rate (%)': h.rate,
    'Total Value': h.invoiceValue,
    'Taxable Value': h.taxable,
    IGST: h.igst,
    CGST: h.cgst,
    SGST: h.sgst,
    Cess: h.cess,
    'Total GST': h.totalGst,
  }));
  const wsHsn = XLSX.utils.json_to_sheet(hsnRows);
  wsHsn['!cols'] = autoWidth(hsnRows);
  XLSX.utils.book_append_sheet(wb, wsHsn, 'HSN Summary (T12)');

  // 5. ECO Sec 52 (Table 14a)
  const ecoRows = result.ecoSummary.map((e) => ({
    'ECO GSTIN (ETIN)': e.etin,
    Operator: e.operatorName,
    'Net Value of Supplies': e.suppval,
    IGST: e.igst,
    CGST: e.cgst,
    SGST: e.sgst,
    Cess: e.cess,
    'TCS IGST': e.tcsIgst,
    'TCS CGST': e.tcsCgst,
    'TCS SGST': e.tcsSgst,
    'Total TCS': e.totalTcs,
  }));
  const wsEco = XLSX.utils.json_to_sheet(ecoRows);
  wsEco['!cols'] = autoWidth(ecoRows);
  XLSX.utils.book_append_sheet(wb, wsEco, 'ECO Sec 52 (T14a)');

  // 6. State Rollup
  const stRows = result.stateSummary.map((s) => ({
    'Place Of Supply': s.pos,
    'Supply Type': s.supplyType,
    'Net Taxable Value': s.taxable,
    IGST: s.igst,
    CGST: s.cgst,
    SGST: s.sgst,
    'Total GST': s.totalGst,
    [`TCS (${result.meta.tcsRatePercent}%)`]: s.tcsAmount,
    'Sale Lines': s.saleCount,
    'Return Lines': s.returnCount,
  }));
  const wsState = XLSX.utils.json_to_sheet(stRows);
  wsState['!cols'] = autoWidth(stRows);
  XLSX.utils.book_append_sheet(wb, wsState, 'State Summary');

  // 7. Amazon B2B (only when real B2B rows exist)
  if (result.amazonB2b && result.amazonB2b.length > 0) {
    const wsB2b = XLSX.utils.json_to_sheet(result.amazonB2b);
    wsB2b['!cols'] = autoWidth(result.amazonB2b);
    XLSX.utils.book_append_sheet(wb, wsB2b, 'Amazon B2B');
  }

  const safeName = result.meta.supplierName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Seller';
  XLSX.writeFile(wb, `GST_Draft_${result.meta.periodIso}_${safeName}.xlsx`);
}
