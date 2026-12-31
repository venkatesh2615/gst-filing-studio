# Audit Report — Legacy GST Ready to File App & Filing Workflow

Audit date: December 2026  
Audited scope: Legacy Tkinter GST analyzer (2023 Excel prototypes + 2025 ZIP analyzer + historical monthly filing folders).

## Critical Issues Found

| # | Severity | Issue in Legacy App | Real Impact Found | Fix in v2.0 |
| --- | --- | --- | --- | --- |
| 1 | **Critical** | Amazon ZIP was mandatory | Forced reusing a zeroed-out `GSTR1-JUNE-2025` file every month from **July 2025 → Nov 2026** (17 months) | Meesho ZIP works alone; Amazon is strictly optional + stale dummy files auto-skipped |
| 2 | **Critical** | Hardcoded TCS rate `1%` (`0.01`) | Notification 15/2024-CT lowered e-commerce TCS to **0.5%** effective July 10, 2024. Nov 2026 showed **₹509.68** instead of **₹254.84** (2× overstated) | Default `0.5%` TCS with configurable toggle to `1.0%` for pre-July 2024 |
| 3 | **High** | Premature per-row rounding | Rounded `tcs_taxable_amount` to 2 decimals before summing → **-₹0.35 drift** on Nov 2026 (671 sales + 97 returns) & raw float artifacts (`874.3199999999999`) | Full-precision summation first; clean rounding only for summary/export |
| 4 | **High** | No CGST / SGST / IGST split | Single `GST Amount` column forced manual intra-state vs inter-state calculations every month | Auto-splits intra-state (home state → equal CGST & SGST) vs inter-state (IGST) |
| 5 | **High** | Missing required return tables | No GSTR-3B Table 3.1(a), Table 3.2, GSTR-1 Table 12 (HSN), or Table 14(a) (ECO Sec 52) | All generated automatically + cross-reconciled |
| 6 | **Medium** | Zero-value dummy rows leaked | Stale Amazon `12%` and `MADHYA PRADESH 5%` rows with `0` taxable value appeared in Nov 2026 output | Filtered out automatically |
| 7 | **Medium** | Unflagged negative net rows | Returns exceeded sales for **Rajasthan 3% (-₹54.37)** in Nov 2026 without any warning | Prominently flagged in Overview, B2CS, and GSTR-3B Table 3.2 |
| 8 | **Medium** | Incomplete state normalization | Only mapped `ANDAMAN & NICOBAR ISLANDS` | Covers all 38 states/UTs, GST POS codes `01`–`38`, `&`/`AND`, legacy names, and Amazon `33-State` format |
| 9 | **Medium** | Messy file/folder clutter | Created `uploaded_files_YYYYMMDDHHMMSS/` inside the source folder & duplicated both ZIPs (e.g. `Aug 2026` had 2 nested run folders) | Direct browser downloads, zero temp folders, zero duplicated ZIPs |
| 10 | **Medium** | Fragile ZIP & Excel parsing | Crashed if `tcs_sales_return.xlsx` was missing, if files were in nested ZIP folders, or if header row shifted | Handles nested ZIPs, missing returns, legacy filenames, and dynamic header detection |
| 11 | **Low** | Outdated Tkinter UI & packaging | No previews/search/copy/JSON; pinned to Python 3.7 (`pandas==1.3.5`), deprecated `distutils` | Modern React + Vite + Tailwind studio; runs locally in browser |

## Real Data Check — November 2026

- **Sales lines:** 671 (taxable ₹62,775.37, tax ₹2,616.32, invoice ₹65,391.68, shipping ₹9,154.54)
- **Return lines:** 97 (taxable ₹11,806.68, tax ₹506.33, invoice ₹12,313.01)
- **Net exact:** taxable **₹50,968.68**, tax **₹2,109.99**, invoice **₹53,078.67**
- **Old app output:** taxable ₹50,968.33 (**-₹0.35 drift**), GST ₹2,109.98, TCS ₹509.68 (**2× overstated**)
- **Dummy Amazon note:** The reused June 2025 Amazon workbook had `B2C Small` taxable values zeroed out (preventing inflated taxable value), **but** its `HSN Summary` sheet still contained old June 2025 data and its zero rows polluted the output.
