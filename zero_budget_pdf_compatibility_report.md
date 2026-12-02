# VAKYA ASTRO – Zero-Budget PDF Compatibility Report

**Date:** 2026-12-02

---

## 1. Render Free (512 MB RAM) PDF Verification

| Item | Status | Observed Result & Limitations |
|---|---|---|
| **Low-Memory PDFKit Engine** | `VERIFIED` | [pdfKitFallback.ts](file:///e:/Vakya%20Panchangam/server/src/services/pdfKitFallback.ts) generated Jathagam (`ta`), Marriage (`bilingual`), and Panchangam (`ta`) PDFs (`%PDF-` header, `> 3 KB` each) with `~101 MB` RSS delta across all 3 reports + font load (`< 150 MB` delta, total RSS `< 450 MB`, safely within Render Free 512 MB). |
| **Tamil Unicode Fonts** | `VERIFIED` | Bundled OFL `NotoSans-Regular.ttf` (`2.05 MB`) and `NotoSansTamil-Regular.ttf` (`340 KB`) in `server/assets/fonts/` for clean Tamil Unicode (`\u0B80-\u0BFF`) rendering. |
| **Charts & Page Numbering** | `VERIFIED` | Draws South Indian 4×4 Rasi (D1) & Navamsa (D9) grids natively via PDFKit `rect()` + `text()`, plus `VAKYA ASTRO – Page X of Y` footers on every page. |
| **Known Limitations vs Puppeteer** | Documented | PDFKit fallback uses clean structured typography & vector 4×4 charts rather than full CSS/HTML/Thiruvalluvar JPEG portrait styling used by Puppeteer; Puppeteer remains automatic whenever Chromium is present. |
