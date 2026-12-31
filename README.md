# GST Filing Studio (v2.0)

A modern, local-first GST drafting web app built specifically for **Meesho sellers** (with **optional Amazon** support). Zero servers, zero uploads, zero dummy files needed.

> Replaces the archived legacy Tkinter app (`v1.0-legacy`). See [AUDIT.md](./AUDIT.md) for every bug and compliance gap found and fixed.

## What's New

- **Meesho ZIP Alone** — No more copying a dummy June 2025 Amazon file every month. Optional Amazon ZIP/XLSX support automatically detects and skips stale zero-value dummy files.
- **Exact Math & 0.5% TCS** — Defaults to `0.5%` TCS per **Notification 15/2024-Central Tax** (with a toggle for `1.0%` historical filings) and eliminates the legacy per-row rounding drift (`-₹0.355` in Nov 2026).
- **Auto CGST / SGST / IGST Split** — Detects your seller GSTIN state code (`33` = Tamil Nadu) and splits intra-state vs inter-state supplies automatically.
- **GSTR-3B Ready Draft** — One-click copy-to-clipboard for every number in Table 3.1(a), Table 3.2, and Table 3.1.1(ii) memo.
- **GSTR-1 Table 7 (B2CS), Table 12 (HSN), and Table 14(a) (ECO Sec 52)** — All built automatically from your Meesho ZIP and cross-reconciled.
- **Portal-Ready Exports** — Clean formatted Excel Workbook (`.xlsx`), B2CS CSV (`.csv`), and **GSTR-1 JSON** (`GSTR1_<GSTIN>_<MMYYYY>.json`) with zero messy `uploaded_files_*` folders or duplicated ZIPs.
- **Modern Light/Dark UI** — Drag-and-drop upload, instant parsing, reconciliation alerts, top-states visual bar chart, search/filter, and built-in sample data preview.
- **100% Private & Local** — Everything parses directly inside your browser. Nothing is ever sent to any server.

## Three Ways to Use GST Filing Studio

1. **Live Web App (Cloudflare — Zero Server Storage):** https://gst-filing-studio.venkatesh2615-panelcoach.workers.dev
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

1. Drop your Meesho ZIP (e.g., `gst_1019822_11_2026.zip`) into GST Filing Studio.
2. Check the **Overview** tab for any warnings (e.g. negative net state/rate rows where returns exceeded sales).
3. Click **GSTR-1 JSON** to download `GSTR1_<GSTIN>_<MMYYYY>.json`.
4. *(Recommended)* Validate once in the official free **GST Returns Offline Tool** from `gst.gov.in`.
5. Upload the JSON on **gst.gov.in → Returns Dashboard → GSTR-1 → Prepare Offline**, review, and **file GSTR-1**.
6. Open **GSTR-3B** — **Table 3.1(a) and Table 3.2 auto-populate automatically from your filed GSTR-1!** Confirm TCS credit (`0.5%`), offset tax, and file with OTP.

## Recommended Folder Structure

```text
OneDrive/GST/GST Filing/
└── 2026-11/
    ├── gst_1019822_11_2026.zip       # Original Meesho download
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
