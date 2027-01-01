import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  CODE_TO_STATE_NAME,
  formatPosLabel,
  getMonthName,
  getStateCodeFromGstin,
  normalizeState,
  parseMonthYearFromFilename,
} from './states.js';

export const DEFAULT_CONFIG = {
  sellerGstin: '',
  homeStateCode: '',
  tcsRatePercent: 0.5, // Effective 10 Jul 2024 (Notification 15/2024-CT)
  defaultUqc: 'PCS',
  includeZeroRows: false,
  skipDummyAmazon: true,
  roundingMode: '2dp', // '2dp' | 'rupee'
};

export function round2(n) {
  const val = Number(n);
  if (!Number.isFinite(val)) return 0;
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function roundRupee(n) {
  const val = Number(n);
  if (!Number.isFinite(val)) return 0;
  return Math.round(val);
}

export function toNum(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const cleaned = String(v).replace(/[,₹\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function readWorkbookFromBuffer(arrayBuffer) {
  return XLSX.read(arrayBuffer, { type: 'array', cellDates: false });
}

function sheetToObjects(sheet, skipRows = 0) {
  return XLSX.utils.sheet_to_json(sheet, {
    range: skipRows,
    defval: '',
    raw: true,
  });
}

function findColumn(rowKeys, candidates) {
  const lowerMap = new Map(rowKeys.map((k) => [String(k).trim().toLowerCase(), k]));
  for (const cand of candidates) {
    const found = lowerMap.get(cand.toLowerCase());
    if (found) return found;
  }
  return null;
}

function isUsefulExcelEntry(entryName) {
  const lower = entryName.toLowerCase();
  if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls')) return false;
  if (lower.includes('__macosx/')) return false;
  const base = entryName.split('/').pop() || entryName;
  if (base.startsWith('~$') || base.startsWith('.')) return false;
  return true;
}

/**
 * Accepts an array of { name, buffer (ArrayBuffer|Uint8Array) } representing
 * either a Meesho ZIP, loose Meesho Excel files (tcs_sales / tcs_sales_return / legacy),
 * and returns parsed sales/return arrays + metadata.
 */
export async function extractMeeshoFiles(files) {
  const excelEntries = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(file.buffer);
      for (const [entryName, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        if (isUsefulExcelEntry(entryName)) {
          const buf = await entry.async('arraybuffer');
          excelEntries.push({
            name: entryName.split('/').pop(),
            fullPath: entryName,
            sourceZip: file.name,
            buffer: buf,
          });
        }
      }
    } else if (isUsefulExcelEntry(file.name)) {
      excelEntries.push({
        name: file.name,
        fullPath: file.name,
        sourceZip: null,
        buffer: file.buffer,
      });
    }
  }

  if (excelEntries.length === 0) {
    throw new Error('No Excel (.xlsx) files found inside the uploaded Meesho file.');
  }

  const pickByPattern = (patterns, excludePatterns = []) => {
    for (const pat of patterns) {
      const hit = excelEntries.find((e) => {
        const bn = e.name.toLowerCase();
        return pat.test(bn) && !excludePatterns.some((ex) => ex.test(bn));
      });
      if (hit) return hit;
    }
    return null;
  };

  const salesEntry = pickByPattern(
    [/^tcs_sales\.xlsx?$/i, /tcs_sales(?!_return)/i, /^forward\.xlsx?$/i, /forwardreports/i, /forward/i],
    [/return/i, /reverse/i, /shipping/i]
  );

  const returnEntry = pickByPattern(
    [/^tcs_sales_return\.xlsx?$/i, /tcs_sales_return/i, /sales_return/i, /^reverse\.xlsx?$/i, /reverse/i],
    [/shipping/i]
  );

  if (!salesEntry) {
    const foundNames = excelEntries.map((e) => e.name).join(', ');
    throw new Error(
      `Could not locate Meesho sales file (tcs_sales.xlsx / ForwardReports.xlsx). Found: ${foundNames}`
    );
  }

  const parseSheetRows = (entry, kind) => {
    const wb = readWorkbookFromBuffer(entry.buffer);
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rows = sheetToObjects(sheet, 0);
    return { rows, sheetName, fileName: entry.name, kind };
  };

  const sales = parseSheetRows(salesEntry, 'sales');
  const returns = returnEntry ? parseSheetRows(returnEntry, 'returns') : null;

  const extraFiles = excelEntries
    .filter((e) => e !== salesEntry && e !== returnEntry)
    .map((e) => e.name);

  return {
    sales,
    returns,
    extraFiles,
    sourceFileName: files.map((f) => f.name).join(', '),
  };
}

function findHeaderRowIndex(sheet, mustContainAny) {
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const limit = Math.min(matrix.length, 15);
  for (let i = 0; i < limit; i++) {
    const rowLower = (matrix[i] || []).map((c) => String(c || '').trim().toLowerCase());
    if (mustContainAny.some((needle) => rowLower.includes(needle.toLowerCase()))) {
      return i;
    }
  }
  return 3; // Amazon standard fallback
}

/**
 * Optional Amazon ZIP or XLSX extractor.
 */
export async function extractAmazonFiles(files) {
  if (!files || files.length === 0) return null;

  let excelEntry = null;
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(file.buffer);
      for (const [entryName, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        if (isUsefulExcelEntry(entryName)) {
          const buf = await entry.async('arraybuffer');
          excelEntry = {
            name: entryName.split('/').pop(),
            fullPath: entryName,
            sourceZip: file.name,
            buffer: buf,
          };
          break;
        }
      }
    } else if (isUsefulExcelEntry(file.name)) {
      excelEntry = {
        name: file.name,
        fullPath: file.name,
        sourceZip: null,
        buffer: file.buffer,
      };
    }
    if (excelEntry) break;
  }

  if (!excelEntry) {
    throw new Error('No valid Amazon GSTR-1 Excel (.xlsx) file found inside the upload.');
  }

  const wb = readWorkbookFromBuffer(excelEntry.buffer);
  const findSheet = (candidates) => {
    for (const c of candidates) {
      const hit = wb.SheetNames.find((s) => s.trim().toLowerCase() === c.toLowerCase());
      if (hit) return hit;
    }
    for (const c of candidates) {
      const hit = wb.SheetNames.find((s) => s.trim().toLowerCase().includes(c.toLowerCase()));
      if (hit) return hit;
    }
    return null;
  };

  const b2csSheetName = findSheet(['B2C Small', 'b2cs', 'B2CS']);
  const b2bSheetName = findSheet(['B2B', 'b2b']);
  const cdnrSheetName = findSheet(['B2B CN (cdnr)', 'cdnr', 'CDNR', 'B2B CN']);
  const hsnSheetName = findSheet(['HSN Summary', 'hsn', 'HSN']);

  const b2csRows = b2csSheetName
    ? sheetToObjects(
        wb.Sheets[b2csSheetName],
        findHeaderRowIndex(wb.Sheets[b2csSheetName], ['Place Of Supply', 'Taxable Value'])
      )
    : [];

  const b2bRows = b2bSheetName
    ? sheetToObjects(
        wb.Sheets[b2bSheetName],
        findHeaderRowIndex(wb.Sheets[b2bSheetName], ['GSTIN/UIN of Recipient', 'Invoice Number', 'Taxable Value'])
      ).filter((r) => Object.values(r).some((v) => String(v ?? '').trim() !== ''))
    : [];

  const cdnrRows = cdnrSheetName
    ? sheetToObjects(
        wb.Sheets[cdnrSheetName],
        findHeaderRowIndex(wb.Sheets[cdnrSheetName], ['GSTIN/UIN of Recipient', 'Note Number', 'Taxable Value'])
      ).filter((r) => Object.values(r).some((v) => String(v ?? '').trim() !== ''))
    : [];

  const hsnRows = hsnSheetName
    ? sheetToObjects(
        wb.Sheets[hsnSheetName],
        findHeaderRowIndex(wb.Sheets[hsnSheetName], ['HSN', 'Taxable Value'])
      ).filter((r) => Object.values(r).some((v) => String(v ?? '').trim() !== ''))
    : [];

  return {
    fileName: excelEntry.name,
    sourceZip: excelEntry.sourceZip,
    detectedPeriod: parseMonthYearFromFilename(excelEntry.name) || parseMonthYearFromFilename(excelEntry.sourceZip || ''),
    b2csRows,
    b2bRows,
    cdnrRows,
    hsnRows,
  };
}

/**
 * Full GST analysis pipeline.
 * Never mutates inputs. Always computes exact unrounded sums before final rounding.
 */
export function analyzeGstData({ meesho, amazon = null, config = {} }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const alerts = [];

  if (!meesho || !meesho.sales) {
    throw new Error('Meesho sales data is required.');
  }

  const normalizeMeeshoRows = (rows, sign) => {
    if (!rows || rows.length === 0) return { rows: [], meta: {}, stats: { count: 0, invalidStates: [] } };
    const keys = Object.keys(rows[0]);
    const stateCol = findColumn(keys, ['end_customer_state_new', 'customer_state', 'state', 'place_of_supply']);
    const rateCol = findColumn(keys, ['gst_rate', 'tax_rate', 'rate']);
    const taxableCol = findColumn(keys, [
      'total_taxable_sale_value',
      'tcs_taxable_amount',
      'taxable_value',
      'taxable_amount',
    ]);
    const taxCol = findColumn(keys, ['tax_amount', 'gst_amount', 'total_tax']);
    const invoiceCol = findColumn(keys, ['total_invoice_value', 'invoice_value', 'gross_value']);
    const shippingCol = findColumn(keys, ['taxable_shipping', 'shipping_taxable']);
    const hsnCol = findColumn(keys, ['hsn_code', 'hsn']);
    const qtyCol = findColumn(keys, ['quantity', 'qty']);
    const gstinCol = findColumn(keys, ['gstin', 'supplier_gstin']);
    const supNameCol = findColumn(keys, ['sup_name', 'supplier_name']);
    const ecoCol = findColumn(keys, ['eco_tcs_gstin', 'eco_gstin', 'etin']);
    const fyCol = findColumn(keys, ['financial_year', 'year']);
    const monthCol = findColumn(keys, ['month_number', 'month']);
    const subOrderCol = findColumn(keys, ['sub_order_num', 'order_id', 'sub_order_id']);
    const enrollCol = findColumn(keys, ['enrollment_no', 'enrolment_no']);
    const txTypeCol = findColumn(keys, ['transaction_type']);
    const supIdCol = findColumn(keys, ['supplier_id']);

    if (!stateCol || !rateCol || !taxableCol) {
      throw new Error(
        `Missing required columns in Meesho file. Found: ${keys.join(', ')}. Expected state, gst_rate, and total_taxable_sale_value/tcs_taxable_amount.`
      );
    }

    const out = [];
    const invalidStates = new Set();
    const seenOrders = new Map();
    let duplicateCount = 0;
    let enrollmentCount = 0;
    let missingHsnCount = 0;
    let rawTaxableSum = 0;
    let rawTaxColSum = 0;
    let rawInvoiceSum = 0;
    let rawShippingSum = 0;
    let roundedRowTaxableSum = 0;

    let detectedGstin = '';
    let detectedName = '';
    let detectedEco = '';
    let detectedYear = null;
    let detectedMonth = null;
    let detectedSupplierId = '';

    for (const row of rows) {
      const stateVal = row[stateCol];
      const rawRate = toNum(row[rateCol]);
      const rawTaxable = toNum(row[taxableCol]);
      if (stateVal === '' && rawTaxable === 0 && rawRate === 0) continue;

      const normState = normalizeState(stateVal);
      if (!normState.matched) invalidStates.add(String(stateVal));

      // Normalize rate: if <= 1 and > 0 (decimal format), convert to %
      const rate = rawRate > 0 && rawRate < 1 ? round2(rawRate * 100) : round2(rawRate);
      const rawTax = taxCol ? toNum(row[taxCol]) : (rawTaxable * rate) / 100;
      const rawInv = invoiceCol ? toNum(row[invoiceCol]) : rawTaxable + rawTax;
      const rawShip = shippingCol ? toNum(row[shippingCol]) : 0;
      const qty = qtyCol ? toNum(row[qtyCol]) : 1;
      const hsn = hsnCol && String(row[hsnCol]).trim() ? String(row[hsnCol]).trim().replace(/\.0+$/, '') : 'MISSING';
      if (hsn === 'MISSING') missingHsnCount++;

      const ecoGstin = ecoCol && String(row[ecoCol]).trim() ? String(row[ecoCol]).trim().toUpperCase() : 'UNKNOWN';
      if (!detectedGstin && gstinCol && String(row[gstinCol]).trim()) {
        detectedGstin = String(row[gstinCol]).trim().toUpperCase();
      }
      if (!detectedName && supNameCol && String(row[supNameCol]).trim()) {
        detectedName = String(row[supNameCol]).trim();
      }
      if (!detectedEco && ecoGstin !== 'UNKNOWN') detectedEco = ecoGstin;
      if (!detectedYear && fyCol && row[fyCol] !== '') detectedYear = Number(row[fyCol]);
      if (!detectedMonth && monthCol && row[monthCol] !== '') detectedMonth = Number(row[monthCol]);
      if (!detectedSupplierId && supIdCol && row[supIdCol] !== '') detectedSupplierId = String(row[supIdCol]).trim();

      if (enrollCol && String(row[enrollCol] || '').trim()) enrollmentCount++;
      if (subOrderCol && String(row[subOrderCol] || '').trim()) {
        const oid = String(row[subOrderCol]).trim();
        const c = (seenOrders.get(oid) || 0) + 1;
        seenOrders.set(oid, c);
        if (c > 1) duplicateCount++;
      }

      rawTaxableSum += rawTaxable;
      rawTaxColSum += rawTax;
      rawInvoiceSum += rawInv;
      rawShippingSum += rawShip;
      roundedRowTaxableSum += round2(rawTaxable);

      out.push({
        source: 'Meesho',
        kind: sign > 0 ? 'sale' : 'return',
        stateName: normState.name,
        stateCode: normState.code,
        stateMatched: normState.matched,
        rate,
        taxable: rawTaxable * sign,
        taxFromFile: rawTax * sign,
        taxCalc: ((rawTaxable * rate) / 100) * sign,
        invoiceValue: rawInv * sign,
        shipping: rawShip * sign,
        hsn,
        qty: qty * sign,
        ecoGstin,
        txType: txTypeCol ? String(row[txTypeCol] || '').trim() : '',
      });
    }

    return {
      rows: out,
      meta: {
        gstin: detectedGstin,
        supplierName: detectedName,
        supplierId: detectedSupplierId,
        ecoGstin: detectedEco,
        year: detectedYear,
        month: detectedMonth,
        hasTaxColumn: Boolean(taxCol),
        hasInvoiceColumn: Boolean(invoiceCol),
        hasHsnColumn: Boolean(hsnCol),
        hasShippingColumn: Boolean(shippingCol),
      },
      stats: {
        count: out.length,
        taxableSum: rawTaxableSum,
        taxColSum: rawTaxColSum,
        invoiceSum: rawInvoiceSum,
        shippingSum: rawShippingSum,
        roundedRowTaxableSum,
        invalidStates: Array.from(invalidStates),
        duplicateCount,
        enrollmentCount,
        missingHsnCount,
      },
    };
  };

  const salesParsed = normalizeMeeshoRows(meesho.sales.rows, 1);
  const returnsParsed = meesho.returns
    ? normalizeMeeshoRows(meesho.returns.rows, -1)
    : {
        rows: [],
        meta: {},
        stats: {
          count: 0,
          taxableSum: 0,
          taxColSum: 0,
          invoiceSum: 0,
          shippingSum: 0,
          roundedRowTaxableSum: 0,
          invalidStates: [],
          duplicateCount: 0,
          enrollmentCount: 0,
          missingHsnCount: 0,
        },
      };

  // Detect seller GSTIN, state code, period
  const sellerGstin = (cfg.sellerGstin || salesParsed.meta.gstin || returnsParsed.meta.gstin || '').toUpperCase();
  const homeStateCode = cfg.homeStateCode || getStateCodeFromGstin(sellerGstin);
  const homeStateName = CODE_TO_STATE_NAME[homeStateCode] || 'TAMIL NADU';
  const supplierName = salesParsed.meta.supplierName || returnsParsed.meta.supplierName || 'Seller';
  const supplierId = salesParsed.meta.supplierId || returnsParsed.meta.supplierId || '';

  const year = salesParsed.meta.year || returnsParsed.meta.year || new Date().getFullYear();
  const month = salesParsed.meta.month || returnsParsed.meta.month || new Date().getMonth() + 1;
  const periodCode = `${String(month).padStart(2, '0')}${year}`; // GSTR-1 fp format MMYYYY
  const periodLabel = `${getMonthName(month)} ${year}`;
  const periodIso = `${year}-${String(month).padStart(2, '0')}`;

  if (!meesho.returns) {
    alerts.push({
      level: 'info',
      title: 'No returns file found',
      detail: 'Proceeded with sales only (tcs_sales_return.xlsx was not present in the ZIP). This is safe if you had zero returns.',
    });
  }

  // Amazon processing (optional + dummy detection!)
  let amazonStatus = {
    provided: Boolean(amazon),
    included: false,
    skippedAsDummy: false,
    fileName: amazon?.fileName || null,
    periodMismatch: false,
    b2csRowCount: 0,
    b2csTaxableTotal: 0,
    b2bCount: 0,
    cdnrCount: 0,
  };

  let amazonNormalizedRows = [];
  let amazonB2bClean = [];

  if (amazon) {
    let rawAmzTaxableTotal = 0;
    const amzTempRows = [];

    if (amazon.b2csRows.length > 0) {
      const aKeys = Object.keys(amazon.b2csRows[0]);
      const posCol = findColumn(aKeys, ['Place Of Supply', 'POS', 'State']);
      const rateCol = findColumn(aKeys, ['Rate', 'GST Rate']);
      const taxValCol = findColumn(aKeys, ['Taxable Value', 'Taxable Amount']);
      const ecoCol = findColumn(aKeys, ['E-Commerce GSTIN', 'ECO GSTIN', 'ETIN']);
      const cessCol = findColumn(aKeys, ['Cess Amount', 'Cess']);

      if (posCol && rateCol && taxValCol) {
        for (const r of amazon.b2csRows) {
          const tv = toNum(r[taxValCol]);
          const rawRt = toNum(r[rateCol]);
          const rt = rawRt > 0 && rawRt < 1 ? round2(rawRt * 100) : round2(rawRt);
          const pos = normalizeState(r[posCol]);
          rawAmzTaxableTotal += tv;

          if (!cfg.includeZeroRows && Math.abs(tv) < 0.0001) continue;

          amzTempRows.push({
            source: 'Amazon',
            kind: tv >= 0 ? 'sale' : 'return',
            stateName: pos.name,
            stateCode: pos.code,
            stateMatched: pos.matched,
            rate: rt,
            taxable: tv,
            taxFromFile: (tv * rt) / 100,
            taxCalc: (tv * rt) / 100,
            invoiceValue: tv + (tv * rt) / 100,
            shipping: 0,
            hsn: null,
            qty: 0,
            ecoGstin: ecoCol && String(r[ecoCol]).trim() ? String(r[ecoCol]).trim().toUpperCase() : '33AAICA3918J1C0',
            cess: cessCol ? toNum(r[cessCol]) : 0,
            txType: 'AMAZON_B2CS',
          });
        }
      }
    }

    const periodMismatch = Boolean(
      amazon.detectedPeriod &&
        (amazon.detectedPeriod.month !== month || amazon.detectedPeriod.year !== year)
    );
    const isZeroDummy = Math.abs(rawAmzTaxableTotal) < 0.005 && amazon.b2bRows.length === 0;

    amazonStatus = {
      provided: true,
      included: false,
      skippedAsDummy: false,
      fileName: amazon.fileName,
      detectedPeriod: amazon.detectedPeriod,
      periodMismatch,
      b2csRowCount: amzTempRows.length,
      b2csTaxableTotal: round2(rawAmzTaxableTotal),
      b2bCount: amazon.b2bRows.length,
      cdnrCount: amazon.cdnrRows.length,
    };

    if (periodMismatch) {
      const amzPeriodStr = `${getMonthName(amazon.detectedPeriod.month)} ${amazon.detectedPeriod.year}`;
      if (isZeroDummy && cfg.skipDummyAmazon) {
        amazonStatus.skippedAsDummy = true;
        alerts.push({
          level: 'warning',
          title: `Skipped empty mismatched-period Amazon report (${amzPeriodStr})`,
          detail: `${amazon.fileName} is from ${amzPeriodStr} (while Meesho is ${periodLabel}) and contains ₹0 taxable value with 0 B2B invoices. It was safely skipped.`,
        });
      } else {
        alerts.push({
          level: 'error',
          title: `Amazon file month mismatch (${amzPeriodStr} vs ${periodLabel})`,
          detail: `${amazon.fileName} appears to be from ${amzPeriodStr}, not ${periodLabel}. Double-check before filing!`,
        });
        amazonNormalizedRows = amzTempRows;
        amazonB2bClean = amazon.b2bRows;
        amazonStatus.included = true;
      }
    } else if (isZeroDummy && cfg.skipDummyAmazon) {
      amazonStatus.skippedAsDummy = true;
      alerts.push({
        level: 'info',
        title: 'Amazon file has ₹0 sales',
        detail: `${amazon.fileName} contains no taxable B2C or B2B transactions for ${periodLabel}.`,
      });
    } else {
      amazonNormalizedRows = amzTempRows;
      amazonB2bClean = amazon.b2bRows;
      amazonStatus.included = true;
      if (amazon.cdnrRows.length > 0) {
        alerts.push({
          level: 'warning',
          title: `Amazon has ${amazon.cdnrRows.length} B2B Credit Note (CDNR) row(s)`,
          detail: 'Review B2B Credit Notes separately in GSTR-1 Table 9B before submitting.',
        });
      }
    }
  }

  // Combine all active rows
  const allRows = [...salesParsed.rows, ...returnsParsed.rows, ...amazonNormalizedRows];
  const tcsRate = Number(cfg.tcsRatePercent) / 100;

  // Group into B2CS (State + Rate) — exact unrounded aggregation!
  const b2csMap = new Map();
  for (const r of allRows) {
    const key = `${r.stateCode}__${r.stateName}__${r.rate}`;
    if (!b2csMap.has(key)) {
      b2csMap.set(key, {
        stateCode: r.stateCode,
        stateName: r.stateName,
        rate: r.rate,
        taxableRaw: 0,
        taxFromFileRaw: 0,
        taxCalcRaw: 0,
        invoiceRaw: 0,
        meeshoTaxableRaw: 0,
        amazonTaxableRaw: 0,
        saleCount: 0,
        returnCount: 0,
      });
    }
    const g = b2csMap.get(key);
    g.taxableRaw += r.taxable;
    g.taxFromFileRaw += r.taxFromFile;
    g.taxCalcRaw += r.taxCalc;
    g.invoiceRaw += r.invoiceValue;
    if (r.source === 'Meesho') {
      g.meeshoTaxableRaw += r.taxable;
      if (r.kind === 'sale') g.saleCount++;
      else g.returnCount++;
    } else {
      g.amazonTaxableRaw += r.taxable;
    }
  }

  const fmtVal = (v) => (cfg.roundingMode === 'rupee' ? roundRupee(v) : round2(v));

  const b2cs = Array.from(b2csMap.values())
    .filter((g) => cfg.includeZeroRows || Math.abs(g.taxableRaw) >= 0.005)
    .map((g) => {
      const isIntra = g.stateCode === homeStateCode;
      const supplyType = isIntra ? 'INTRA' : 'INTER';
      const taxable = round2(g.taxableRaw);
      // Use calculated tax from net taxable * rate / 100 (matches GST portal formula)
      const gstTotalRaw = (g.taxableRaw * g.rate) / 100;
      const igst = isIntra ? 0 : round2(gstTotalRaw);
      const cgst = isIntra ? round2(gstTotalRaw / 2) : 0;
      const samt = isIntra ? cgst : 0;
      const totalGst = round2(igst + cgst + samt);
      const tcsAmount = round2(g.taxableRaw * tcsRate);
      const fileTaxDiff = round2(g.taxFromFileRaw - gstTotalRaw);

      return {
        pos: formatPosLabel(g.stateCode, g.stateName),
        stateCode: g.stateCode,
        stateName: g.stateName,
        supplyType,
        rate: g.rate,
        taxable,
        taxableRaw: g.taxableRaw,
        igst,
        cgst,
        sgst: samt,
        cess: 0,
        totalGst,
        tcsAmount,
        meeshoTaxable: round2(g.meeshoTaxableRaw),
        amazonTaxable: round2(g.amazonTaxableRaw),
        saleCount: g.saleCount,
        returnCount: g.returnCount,
        fileTaxDiff,
        isNegative: g.taxableRaw < -0.005,
      };
    })
    .sort((a, b) => a.stateName.localeCompare(b.stateName) || a.rate - b.rate);

  // Totals from exact raw sums
  const netTaxableRaw = allRows.reduce((s, r) => s + r.taxable, 0);
  const netTaxFromFileRaw = allRows.reduce((s, r) => s + r.taxFromFile, 0);
  const netTaxCalcRaw = allRows.reduce((s, r) => s + r.taxCalc, 0);
  const netInvoiceRaw = allRows.reduce((s, r) => s + r.invoiceValue, 0);
  const netShippingRaw = allRows.reduce((s, r) => s + r.shipping, 0);

  // Exact split totals from b2cs rows (keeps GSTR-3B 3.1a & GSTR-1 Table 7 consistent to the paisa!)
  const totalTaxable = round2(b2cs.reduce((s, r) => s + r.taxable, 0));
  const totalIgst = round2(b2cs.reduce((s, r) => s + r.igst, 0));
  const totalCgst = round2(b2cs.reduce((s, r) => s + r.cgst, 0));
  const totalSgst = round2(b2cs.reduce((s, r) => s + r.sgst, 0));
  const totalGst = round2(totalIgst + totalCgst + totalSgst);
  const totalTcs = round2(netTaxableRaw * tcsRate);
  const oldTcs1Pct = round2(netTaxableRaw * 0.01);

  // GSTR-3B Table 3.2 (Inter-state supplies to unregistered persons, state-wise)
  const t32Map = new Map();
  for (const row of b2cs) {
    if (row.supplyType !== 'INTER') continue;
    const key = row.stateCode;
    if (!t32Map.has(key)) {
      t32Map.set(key, {
        pos: row.pos,
        stateCode: row.stateCode,
        stateName: row.stateName,
        taxableRaw: 0,
        igstRaw: 0,
      });
    }
    const g = t32Map.get(key);
    g.taxableRaw += row.taxable;
    g.igstRaw += row.igst;
  }

  const table32 = Array.from(t32Map.values())
    .map((g) => ({
      pos: g.pos,
      stateCode: g.stateCode,
      stateName: g.stateName,
      taxable: fmtVal(g.taxableRaw),
      taxable2dp: round2(g.taxableRaw),
      igst: fmtVal(g.igstRaw),
      igst2dp: round2(g.igstRaw),
      isNegative: g.taxableRaw < -0.005,
    }))
    .sort((a, b) => a.stateName.localeCompare(b.stateName));

  // State Summary (all states including intra-state)
  const stMap = new Map();
  for (const row of b2cs) {
    if (!stMap.has(row.stateName)) {
      stMap.set(row.stateName, {
        pos: row.pos,
        stateCode: row.stateCode,
        stateName: row.stateName,
        supplyType: row.supplyType,
        taxable: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        tcsAmount: 0,
        saleCount: 0,
        returnCount: 0,
      });
    }
    const s = stMap.get(row.stateName);
    s.taxable += row.taxable;
    s.igst += row.igst;
    s.cgst += row.cgst;
    s.sgst += row.sgst;
    s.totalGst += row.totalGst;
    s.tcsAmount += row.tcsAmount;
    s.saleCount += row.saleCount;
    s.returnCount += row.returnCount;
  }
  const stateSummary = Array.from(stMap.values())
    .map((s) => ({
      ...s,
      taxable: round2(s.taxable),
      igst: round2(s.igst),
      cgst: round2(s.cgst),
      sgst: round2(s.sgst),
      totalGst: round2(s.totalGst),
      tcsAmount: round2(s.tcsAmount),
    }))
    .sort((a, b) => b.taxable - a.taxable);

  // Rate Summary
  const rtMap = new Map();
  for (const row of b2cs) {
    if (!rtMap.has(row.rate)) {
      rtMap.set(row.rate, { rate: row.rate, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalGst: 0, saleCount: 0, returnCount: 0 });
    }
    const r = rtMap.get(row.rate);
    r.taxable += row.taxable;
    r.igst += row.igst;
    r.cgst += row.cgst;
    r.sgst += row.sgst;
    r.totalGst += row.totalGst;
    r.saleCount += row.saleCount;
    r.returnCount += row.returnCount;
  }
  const rateSummary = Array.from(rtMap.values())
    .map((r) => ({
      ...r,
      taxable: round2(r.taxable),
      igst: round2(r.igst),
      cgst: round2(r.cgst),
      sgst: round2(r.sgst),
      totalGst: round2(r.totalGst),
    }))
    .sort((a, b) => a.rate - b.rate);

  // HSN Summary (GSTR-1 Table 12B — B2C) from Meesho rows
  const hsnMap = new Map();
  for (const r of allRows) {
    if (!r.hsn) continue;
    const key = `${r.hsn}__${r.rate}`;
    if (!hsnMap.has(key)) {
      hsnMap.set(key, {
        hsn: r.hsn,
        uqc: cfg.defaultUqc,
        rate: r.rate,
        qty: 0,
        invoiceRaw: 0,
        taxableRaw: 0,
        igstRaw: 0,
        cgstRaw: 0,
        sgstRaw: 0,
      });
    }
    const h = hsnMap.get(key);
    const isIntra = r.stateCode === homeStateCode;
    const taxRaw = (r.taxable * r.rate) / 100;
    h.qty += r.qty;
    h.invoiceRaw += r.invoiceValue;
    h.taxableRaw += r.taxable;
    if (isIntra) {
      h.cgstRaw += taxRaw / 2;
      h.sgstRaw += taxRaw / 2;
    } else {
      h.igstRaw += taxRaw;
    }
  }

  const hsnSummary = Array.from(hsnMap.values())
    .filter((h) => Math.abs(h.taxableRaw) >= 0.005 || Math.abs(h.qty) > 0)
    .map((h, idx) => {
      const igst = round2(h.igstRaw);
      const cgst = round2(h.cgstRaw);
      const sgst = round2(h.sgstRaw);
      return {
        num: idx + 1,
        hsn: h.hsn,
        desc: '',
        uqc: h.uqc,
        qty: round2(h.qty),
        rate: h.rate,
        invoiceValue: round2(h.invoiceRaw),
        taxable: round2(h.taxableRaw),
        igst,
        cgst,
        sgst,
        cess: 0,
        totalGst: round2(igst + cgst + sgst),
      };
    })
    .sort((a, b) => a.hsn.localeCompare(b.hsn) || a.rate - b.rate)
    .map((h, idx) => ({ ...h, num: idx + 1 }));

  // ECO Summary (GSTR-1 Table 14(a) — Section 52 TCS operators)
  const ecoMap = new Map();
  for (const r of allRows) {
    const etin = r.ecoGstin || 'UNKNOWN';
    if (!ecoMap.has(etin)) {
      ecoMap.set(etin, {
        etin,
        operatorName: etin.includes('AARCM') ? 'Meesho (Fashnear Technologies)' : etin.includes('AAICA') ? 'Amazon Seller Services' : r.source,
        source: r.source,
        taxableRaw: 0,
        igstRaw: 0,
        cgstRaw: 0,
        sgstRaw: 0,
        tcsIntraTaxableRaw: 0,
        tcsInterTaxableRaw: 0,
      });
    }
    const e = ecoMap.get(etin);
    const isIntra = r.stateCode === homeStateCode;
    const taxRaw = (r.taxable * r.rate) / 100;
    e.taxableRaw += r.taxable;
    if (isIntra) {
      e.cgstRaw += taxRaw / 2;
      e.sgstRaw += taxRaw / 2;
      e.tcsIntraTaxableRaw += r.taxable;
    } else {
      e.igstRaw += taxRaw;
      e.tcsInterTaxableRaw += r.taxable;
    }
  }

  const ecoSummary = Array.from(ecoMap.values())
    .filter((e) => Math.abs(e.taxableRaw) >= 0.005)
    .map((e) => ({
      etin: e.etin,
      operatorName: e.operatorName,
      source: e.source,
      suppval: round2(e.taxableRaw),
      igst: round2(e.igstRaw),
      cgst: round2(e.cgstRaw),
      sgst: round2(e.sgstRaw),
      cess: 0,
      tcsCgst: round2(e.tcsIntraTaxableRaw * (tcsRate / 2)),
      tcsSgst: round2(e.tcsIntraTaxableRaw * (tcsRate / 2)),
      tcsIgst: round2(e.tcsInterTaxableRaw * tcsRate),
      totalTcs: round2(e.taxableRaw * tcsRate),
    }));

  // Audit & Reconciliation Alerts
  const negB2cs = b2cs.filter((r) => r.isNegative);
  if (negB2cs.length > 0) {
    alerts.push({
      level: 'warning',
      title: `${negB2cs.length} negative net state/rate row(s) detected`,
      detail: `${negB2cs.map((r) => `${r.stateName} ${r.rate}% (₹${r.taxable.toFixed(2)})`).join(', ')}. Returns exceeded sales this month. Verify whether Table 7 / Table 3.2 accepts negative adjustments or adjust in the next positive month.`,
    });
  }

  const negT32 = table32.filter((r) => r.isNegative);
  if (negT32.length > 0) {
    alerts.push({
      level: 'warning',
      title: `${negT32.length} negative state total(s) in GSTR-3B Table 3.2`,
      detail: `States: ${negT32.map((r) => `${r.stateName} (₹${r.taxable2dp.toFixed(2)})`).join(', ')}. The GST portal sometimes rejects negative rows in Table 3.2.`,
    });
  }

  const allInvalidStates = [...new Set([...salesParsed.stats.invalidStates, ...returnsParsed.stats.invalidStates])];
  if (allInvalidStates.length > 0) {
    alerts.push({
      level: 'error',
      title: 'Unrecognized state name(s) found',
      detail: `Could not match GST state code for: ${allInvalidStates.join(', ')}. Check state mapping before uploading JSON.`,
    });
  }

  const oldRoundingDrift = round2(
    (salesParsed.stats.roundedRowTaxableSum - returnsParsed.stats.roundedRowTaxableSum) -
      (salesParsed.stats.taxableSum - returnsParsed.stats.taxableSum)
  );
  const taxVsFileDiff = round2(netTaxCalcRaw - netTaxFromFileRaw);
  const invoiceCheckDiff = round2(netInvoiceRaw - (netTaxableRaw + netTaxFromFileRaw));
  const hsnTaxableTotal = round2(hsnSummary.reduce((s, h) => s + h.taxable, 0));
  const hsnVsB2csDiff = round2(hsnTaxableTotal - totalTaxable);

  if (Math.abs(oldRoundingDrift) >= 0.05) {
    alerts.push({
      level: 'success',
      title: `Full-precision summation active (₹${Math.abs(oldRoundingDrift).toFixed(2)} drift avoided)`,
      detail: `Line items were summed at full precision before final rounding (vs ${oldRoundingDrift > 0 ? '+' : ''}₹${oldRoundingDrift.toFixed(2)} drift from per-row rounding).`,
    });
  }

  if (Math.abs(taxVsFileDiff) > 0.5) {
    alerts.push({
      level: 'warning',
      title: `Tax formula variance: ₹${taxVsFileDiff.toFixed(2)}`,
      detail: 'Difference between calculated GST (taxable × rate) and reported tax_amount in Meesho files.',
    });
  }

  if (salesParsed.stats.duplicateCount > 0) {
    alerts.push({
      level: 'info',
      title: `${salesParsed.stats.duplicateCount} repeated sub_order_num entries in sales`,
      detail: 'Normal for multi-quantity split lines or re-invoices, worth noting if unexpected.',
    });
  }

  if (salesParsed.stats.enrollmentCount + returnsParsed.stats.enrollmentCount > 0) {
    alerts.push({
      level: 'info',
      title: `${salesParsed.stats.enrollmentCount + returnsParsed.stats.enrollmentCount} enrollment_no rows present`,
      detail: 'Some rows contain an enrollment number (unregistered / composition ID).',
    });
  }

  if (!amazon) {
    alerts.push({
      level: 'success',
      title: 'Meesho-only draft ready',
      detail: 'Generated directly from your Meesho export. Add an Amazon GSTR-1 report anytime as an optional upload to merge both.',
    });
  }

  const returnRatePct = salesParsed.stats.taxableSum > 0
    ? round2((returnsParsed.stats.taxableSum / salesParsed.stats.taxableSum) * 100)
    : 0;

  return {
    meta: {
      sellerGstin: sellerGstin || 'NOT_DETECTED',
      homeStateCode,
      homeStateName,
      supplierName,
      supplierId,
      periodCode,
      periodLabel,
      periodIso,
      year,
      month,
      sourceFileName: meesho.sourceFileName,
      salesFileName: meesho.sales.fileName,
      returnsFileName: meesho.returns?.fileName || null,
      extraFiles: meesho.extraFiles || [],
      tcsRatePercent: cfg.tcsRatePercent,
      roundingMode: cfg.roundingMode,
      generatedAt: new Date().toISOString(),
    },
    amazonStatus,
    reconciliation: {
      grossSalesCount: salesParsed.stats.count,
      returnsCount: returnsParsed.stats.count,
      grossSalesTaxable: round2(salesParsed.stats.taxableSum),
      grossSalesTax: round2(salesParsed.stats.taxColSum),
      grossSalesInvoice: round2(salesParsed.stats.invoiceSum),
      grossShipping: round2(salesParsed.stats.shippingSum),
      returnsTaxable: round2(returnsParsed.stats.taxableSum),
      returnsTax: round2(returnsParsed.stats.taxColSum),
      returnsInvoice: round2(returnsParsed.stats.invoiceSum),
      netTaxableExact: round2(netTaxableRaw),
      netTaxFromFileExact: round2(netTaxFromFileRaw),
      netTaxCalcExact: round2(netTaxCalcRaw),
      netInvoiceExact: round2(netInvoiceRaw),
      netShippingExact: round2(netShippingRaw),
      returnRatePct,
      taxVsFileDiff,
      invoiceCheckDiff,
      oldRoundingDrift,
      hsnTaxableTotal,
      hsnVsB2csDiff,
      oldTcs1Pct,
      tcsOverstatementFixed: round2(oldTcs1Pct - totalTcs),
    },
    totals: {
      taxable: totalTaxable,
      igst: totalIgst,
      cgst: totalCgst,
      sgst: totalSgst,
      cess: 0,
      totalGst,
      tcsAmount: totalTcs,
      roundedTaxable: roundRupee(totalTaxable),
      roundedIgst: roundRupee(totalIgst),
      roundedCgst: roundRupee(totalCgst),
      roundedSgst: roundRupee(totalSgst),
      roundedTotalGst: roundRupee(totalGst),
    },
    gstr3b: {
      table31a: {
        taxable: fmtVal(totalTaxable),
        taxable2dp: totalTaxable,
        taxableRounded: roundRupee(totalTaxable),
        igst: fmtVal(totalIgst),
        igst2dp: totalIgst,
        igstRounded: roundRupee(totalIgst),
        cgst: fmtVal(totalCgst),
        cgst2dp: totalCgst,
        cgstRounded: roundRupee(totalCgst),
        sgst: fmtVal(totalSgst),
        sgst2dp: totalSgst,
        sgstRounded: roundRupee(totalSgst),
        cess: 0,
      },
      table32,
      table311ii: {
        taxable: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
        note: 'Meesho goods are Section 52 (TCS), NOT Section 9(5). Leave Table 3.1.1(ii) at ₹0 unless you sell notified services (e.g. restaurant/cab).',
      },
    },
    b2cs,
    stateSummary,
    rateSummary,
    hsnSummary,
    ecoSummary,
    amazonB2b: amazonB2bClean,
    alerts,
  };
}
