# GST Filing Studio (v2.0)

A modern, local-first GST return drafting studio for **Meesho & Amazon sellers** in India. Works with Meesho alone or combined with Amazon — processed temporarily in your browser's RAM with zero server storage.

## Supported Inputs

- **Meesho (Primary):** Monthly GST ZIP (`gst_XXXXXX_MM_YYYY.zip`), legacy ZIP formats, or loose Excel files (`tcs_sales.xlsx` and optional `tcs_sales_return.xlsx`).
- **Amazon (Optional):** Monthly GSTR-1 ready-to-file report (`.zip` or `.xlsx`). Merges `B2C Small` and `B2B` sheets automatically; flags `CDNR` credit notes separately; skips empty/mismatched-period files.

## Features

- **Meesho Standalone or Combined With Amazon** — Upload your Meesho GST ZIP (or loose `tcs_sales.xlsx` / `tcs_sales_return.xlsx` files) alone, or optionally attach your Amazon GSTR-1 report (`.zip` or `.xlsx`) to merge B2C Small & B2B into one unified draft. Empty or mismatched-period Amazon files are automatically flagged and safely skipped.
- **Exact Precision & 0.5% TCS** — Aggregates full-precision line values before final rounding (eliminating per-row rounding drift) and calculates e-commerce TCS at **0.5%** per Notification 15/2024-Central Tax (toggleable to `1.0%` for pre-July 2024 periods).
- **Automatic CGST / SGST / IGST Split** — Reads your seller GSTIN state code and automatically separates intra-state (equal CGST & SGST) vs inter-state (IGST) supplies across all 38 Indian states and UTs.
- **Complete Filing Tables** — Generates **GSTR-3B** (Table 3.1(a), Table 3.2, and Table 3.1.1(ii) memo), **GSTR-1 Table 7 (B2CS)**, **Table 12 (HSN B2C Summary)**, **Table 14(a) (ECO Sec 52)**, and **Amazon B2B** (when present) — with click-to-copy on every value.
- **Portal-Ready Exports** — Download a formatted multi-sheet Excel workbook (`.xlsx`), B2CS CSV (`.csv`), and **GSTR-1 JSON** (`GST3.2.4` schema: `b2cs`, `hsn.hsn_b2c`, `supeco.clttx`).
- **Smart Audit & Reconciliation** — Cross-checks formula GST against marketplace `tax_amount`, reconciles HSN vs B2CS totals, flags negative net state/rate rows, detects duplicate sub-orders, and validates state codes.
- **100% Temporary & Private** — Zero backend, zero databases, zero permanent file storage. All parsing runs in browser RAM and clears immediately on refresh, tab close, or clicking **Clear RAM**.
- **Web, Mobile PWA & Windows App** — Viewport-locked responsive light/dark UI with accessible navigation, installable on Android/iOS/desktop, plus a lightweight native Windows launcher (`GstStudioApp.exe`).

## Three Ways to Use GST Filing Studio

1. **Live Web App (Cloudflare Pages — Zero Server Storage):** https://vm-labs-meesho-gst-filing-studio.pages.dev
   - Files are parsed **temporarily in browser RAM only** — never uploaded or stored permanently. Click **Clear RAM** anytime.
2. **Mobile App (Android & iPhone PWA):** Open the live URL above in Chrome/Safari → tap **Install App** / **Add to Home Screen** for an offline-capable app with bottom tab navigation and custom icon.
3. **Windows Desktop App (`GST Filing Studio.exe`):** Build and pin directly to your Windows taskbar:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File windows\build-desktop.ps1
```

Then right-click **`GST Filing Studio`** on your Desktop or Start Menu → **Pin to taskbar**!
It serves the bundled `dist/` locally on `127.0.0.1` inside a standalone chromeless app window and stops automatically when you close it.

## Quick Start (Web Dev)

```powershell
npm install
npm run dev
```

Or double-click **`Start GST Studio.bat`** on Windows.

### Production Build & Deploy

```powershell
npm run build
```

Because GST Filing Studio is 100% client-side, the `dist/` folder can be hosted for free on **GitHub Pages**, **Vercel**, or **Cloudflare Pages** — or run strictly locally on your computer.

## Verify Engine Against Local Data

```powershell
npm run test:engine
```

## How to Submit GSTR-3B With Almost Zero Manual Input

1. Drop your Meesho ZIP (e.g., `gst_XXXXXX_11_2026.zip`) into GST Filing Studio.
2. Check the **Overview** tab for any warnings (e.g. negative net state/rate rows where returns exceeded sales).
3. Click **GSTR-1 JSON** to download `GSTR1_<GSTIN>_<MMYYYY>.json`.
4. *(Recommended)* Validate once in the official free **GST Returns Offline Tool** from `gst.gov.in`.
5. Upload the JSON on **gst.gov.in → Returns Dashboard → GSTR-1 → Prepare Offline**, review, and **file GSTR-1**.
6. Open **GSTR-3B** — **Table 3.1(a) and Table 3.2 auto-populate automatically from your filed GSTR-1!** Confirm TCS credit (`0.5%`), offset tax, and file with OTP.

## Recommended Folder Structure

```text
OneDrive/GST/GST Filing/
└── 2026-11/
    ├── gst_XXXXXX_11_2026.zip        # Original Meesho download
    ├── GST_Draft_2026-11_Seller.xlsx # Single clean workbook
    ├── GSTR1_33..._112026.json       # Portal upload file
    └── filed/                        # Filed GSTR-1 & GSTR-3B PDFs
```

## Privacy & Git Safety

`.gitignore` blocks `*.zip`, `*.xlsx`, `*.xls`, `*.csv`, and `data/` so real GST filings are never accidentally committed.

## Push to GitHub

```powershell
git remote add origin https://github.com/venkatesh2615/gst-filing-studio.git
git push -u origin main
```
