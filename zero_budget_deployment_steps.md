# VAKYA ASTRO – Zero-Budget Deployment Steps & Required Code Changes

**Date:** 2026-12-02  
**Status:** Awaiting User Approval Before Code Edits or Deployment

---

## 1. Required Code Changes (Not Yet Applied)
1. **Frontend API Origin (`client/src/services/api.ts`):**
   - Prefix `/api${path}` and `${storagePath}?ticket=...` with `import.meta.env.VITE_API_BASE_URL || ''` so `https://<app>.pages.dev` calls `https://<app>.onrender.com`.
2. **Cross-Site CORS & Cookie Settings (`server/src/app.ts`):**
   - Set `ALLOWED_ORIGINS=https://<app>.pages.dev` in Render env vars.
   - Support `sameSite: 'none', secure: true` on `vakya_csrf` when `CROSS_SITE_COOKIES=true` (different eTLD+1 domains: `pages.dev` vs `onrender.com`).
3. **Stateless / On-Demand PDF Rendering (`server/src/services/pdfService.ts`, `server/src/app.ts`):**
   - Persist `payloadJson` in `PDFReport` (or regenerate from `HoroscopeChart`) so `/storage/pdfs/:fileName` regenerates the PDF buffer on-demand if Render's ephemeral disk was wiped.
   - Configure low-memory Chromium (`@sparticuz/chromium` or `pdfkit` fallback) to stay safely within Render Free's **512 MB RAM** limit.
4. **Encrypted Backup Download Endpoint (`server/src/app.ts`):**
   - Add Owner-only download endpoint for `.enc.json` backups so encrypted snapshots can be saved off-site without paid S3/R2.

---

## 2. Deployment Sequence (After Approval & Code Changes)
1. **Neon Free PostgreSQL (Cardless):** Create project → copy `DATABASE_URL` (pooled/direct) → run `npx prisma migrate deploy --schema=server/prisma/postgres/schema.prisma` + idempotent `npm run db:seed`.
2. **Render Free Web Service (Cardless):** Connect repo → Root dir `.` → Build: `npm install && npx prisma generate --schema=server/prisma/postgres/schema.prisma && npm run build --workspace=server` → Start: `npx prisma migrate deploy --schema=server/prisma/postgres/schema.prisma && node server/dist/index.js`. Set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `BACKUP_ENCRYPTION_KEY`, `ALLOWED_ORIGINS`, and rotated `PROKERALA_*` in Render Environment settings.
3. **Cloudflare Pages (Cardless):** Connect repo → Root dir `client` → Build: `npm run build` → Output: `dist` → Env var: `VITE_API_BASE_URL=https://<service>.onrender.com`.
4. **Verify:** Run smoke tests against `https://<project>.pages.dev` + `https://<service>.onrender.com/api/health/ready`.
