# VAKYA ASTRO – Zero-Budget Code Changes Report

**Date:** 2026-12-02  
**Target Stack:** Cloudflare Pages (`*.pages.dev`) + Render Free Web Service (`*.onrender.com`) + Neon Free PostgreSQL 16  
**Restrictions Honored:** No deployment, no GitHub push, Native Vakya preserved as primary engine, Drik/Prokerala kept separate.

---

## 1. Code & Schema Changes Applied

1. **Frontend API Origin & Same-Origin Proxy:**
   - [api.ts](file:///e:/Vakya%20Panchangam/client/src/services/api.ts): Added `API_ORIGIN` from `import.meta.env.VITE_API_BASE_URL` for both `apiRequest()` and `openProtectedPdf()`, with `credentials: API_ORIGIN ? 'include' : 'same-origin'`.
   - [api/[[path]].js](file:///e:/Vakya%20Panchangam/client/functions/api/%5B%5Bpath%5D%5D.js) & [storage/[[path]].js](file:///e:/Vakya%20Panchangam/client/functions/storage/%5B%5Bpath%5D%5D.js): Added **Cloudflare Pages Functions** same-origin proxy to `env.RENDER_API_ORIGIN` so `/api/*` and `/storage/*` remain same-origin on `*.pages.dev` without cross-site cookie friction.
2. **Cross-Site Cookie & CORS Support ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)):**
   - Added `CROSS_SITE_COOKIES=true` support (`SameSite=None; Secure` in `NODE_ENV=production`) alongside exact `ALLOWED_ORIGINS` allowlisting (never wildcard `*` with credentials).
3. **Low-Memory Tamil PDFKit Fallback & Ephemeral Regeneration:**
   - Added [pdfKitFallback.ts](file:///e:/Vakya%20Panchangam/server/src/services/pdfKitFallback.ts) using `pdfkit` + OFL `NotoSans-Regular.ttf` & `NotoSansTamil-Regular.ttf` in `server/assets/fonts/`.
   - Wired `shouldUseLowMemoryPdf()` into [pdfService.ts](file:///e:/Vakya%20Panchangam/server/src/services/pdfService.ts) (`PDF_ENGINE=pdfkit` or when no Chromium binary is present) and added low-memory Chromium flags (`--disable-dev-shm-usage`, `--disable-gpu`, `--no-zygote`).
   - Added nullable `payloadJson` column to `PDFReport` across [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.prisma), [schema.postgres.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.postgres.prisma), [postgres/schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/postgres/schema.prisma), and reviewed migration [20261202010000_add_pdf_payload_json/migration.sql](file:///e:/Vakya%20Panchangam/server/prisma/postgres/migrations/20261202010000_add_pdf_payload_json/migration.sql).
   - Updated `/storage/pdfs/:fileName` in [app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts) with `sendOrRegeneratePdf()` to transparently regenerate missing PDFs from Neon PostgreSQL records.
4. **Owner-Only Encrypted Backup Download & Export ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)):**
   - Hardened `GET /api/admin/backups/:id/download` with `apiRateLimiter`, `decryptAndVerifyBackupFile()` integrity check, and `AuditLog`.
   - Added `POST /api/admin/backups/encrypted/export` (`requireAuth`, `requireRole('OWNER')`, `apiRateLimiter`, `AuditLog`) to create, verify, and stream AES-256-GCM `.enc.json` snapshots directly without relying on Render's ephemeral disk.
5. **Regression Tests:** Added [zeroBudget.test.ts](file:///e:/Vakya%20Panchangam/server/src/zeroBudget.test.ts).
