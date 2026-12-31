import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { extractMeeshoFiles, extractAmazonFiles, analyzeGstData } from '../src/lib/gstEngine.js';
import { buildGstr1Json } from '../src/lib/exporters.js';
import { buildSampleMeeshoData } from '../src/lib/sampleData.js';

console.log('=== GST Filing Studio Engine Verification ===\n');

// Test 1: Built-in synthetic sample dataset (always runs in CI/GitHub)
{
  const sampleMeesho = buildSampleMeeshoData();
  const sRes = analyzeGstData({ meesho: sampleMeesho, amazon: null });
  assert.equal(sRes.meta.homeStateCode, '33');
  assert.equal(sRes.totals.cgst, sRes.totals.sgst, 'CGST must equal SGST');
  assert.ok(sRes.b2cs.some((r) => r.stateName === 'ANDAMAN AND NICOBAR ISLANDS' && r.stateCode === '35'));
  assert.ok(sRes.b2cs.some((r) => r.stateName === 'RAJASTHAN' && r.rate === 3 && r.isNegative));
  assert.ok(Math.abs(sRes.reconciliation.hsnVsB2csDiff) < 0.05);
  assert.equal(sRes.b2cs.filter((r) => r.taxable === 0).length, 0);

  const json = buildGstr1Json(sRes);
  assert.equal(json.version, 'GST3.2.4', 'GSTR-1 JSON must include schema version');
  assert.equal(json.hash, 'hash', 'GSTR-1 JSON must include hash field');
  assert.ok(Array.isArray(json.b2cs) && json.b2cs.length > 0);
  assert.ok(Array.isArray(json.hsn.hsn_b2c) && json.hsn.hsn_b2c.length > 0);
  assert.ok(json.hsn.hsn_b2c.every((h) => !('val' in h)), 'hsn_b2c must not contain forbidden val key');
  assert.ok(Array.isArray(json.supeco.clttx) && json.supeco.clttx.length > 0);
  assert.ok(json.supeco.clttx.every((c) => c.flag === 'N'), 'supeco.clttx entries must include flag: N');
  const intraRows = json.b2cs.filter((r) => r.sply_ty === 'INTRA');
  const interRows = json.b2cs.filter((r) => r.sply_ty === 'INTER');
  assert.ok(intraRows.every((r) => r.camt === r.samt && !('iamt' in r)));
  assert.ok(interRows.every((r) => 'iamt' in r && !('camt' in r) && !('samt' in r)));
  console.log('[PASS] Synthetic sample dataset + GSTR-1 JSON schema verified.');
}

// Test 2: Optional local real-file test via env vars MEESHO_TEST_ZIP & AMZ_DUMMY_ZIP
const meeshoZip = process.env.MEESHO_TEST_ZIP;
const dummyAmzZip = process.env.AMZ_DUMMY_ZIP;

if (meeshoZip && fs.existsSync(meeshoZip)) {
  const buf = fs.readFileSync(meeshoZip);
  const meesho = await extractMeeshoFiles([{ name: path.basename(meeshoZip), buffer: buf }]);
  const res = analyzeGstData({ meesho, amazon: null });

  console.log('\nReal ZIP Summary:');
  console.log('  Period:', res.meta.periodLabel, '| Sales:', res.reconciliation.grossSalesCount, '| Returns:', res.reconciliation.returnsCount);
  console.log('  Net Taxable:', res.totals.taxable, '| IGST:', res.totals.igst, '| CGST:', res.totals.cgst, '| SGST:', res.totals.sgst, '| Total GST:', res.totals.totalGst);
  console.log('  TCS @ 0.5%:', res.totals.tcsAmount, '| Legacy 1% TCS:', res.reconciliation.oldTcs1Pct);
  console.log('  Rounding drift prevented:', res.reconciliation.oldRoundingDrift);
  console.log('  Tax formula diff:', res.reconciliation.taxVsFileDiff, '| HSN diff:', res.reconciliation.hsnVsB2csDiff);

  assert.equal(res.totals.cgst, res.totals.sgst, 'CGST must equal SGST for portal validation');
  assert.equal(res.b2cs.filter((r) => r.taxable === 0).length, 0);
  assert.ok(Math.abs(res.totals.igst + res.totals.cgst + res.totals.sgst - res.totals.totalGst) < 0.01);
  assert.ok(Math.abs(res.reconciliation.hsnVsB2csDiff) < 0.05);
  assert.ok(Math.abs(res.reconciliation.taxVsFileDiff) < 0.05);
  console.log('[PASS] Real Meesho ZIP verified.');

  if (dummyAmzZip && fs.existsSync(dummyAmzZip)) {
    const amzBuf = fs.readFileSync(dummyAmzZip);
    const amazon = await extractAmazonFiles([{ name: path.basename(dummyAmzZip), buffer: amzBuf }]);
    const resWithDummy = analyzeGstData({ meesho, amazon });
    assert.equal(resWithDummy.amazonStatus.skippedAsDummy, true);
    assert.equal(resWithDummy.totals.taxable, res.totals.taxable);
    assert.equal(resWithDummy.b2cs.length, res.b2cs.length);
    console.log('[PASS] Stale dummy Amazon ZIP auto-detected & skipped.');
  }
}

console.log('\nALL ENGINE VERIFICATION TESTS PASSED!');
