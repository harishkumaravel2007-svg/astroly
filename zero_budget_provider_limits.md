# VAKYA ASTRO – Zero-Budget Provider Limits & Compatibility

**Date:** 2026-12-02

---

## 1. Verified Free-Tier Quotas & Card Policies

| Provider | Card Required? | Compute / Storage Limits | Sleep / Cold-Start Behavior | Impact on VAKYA ASTRO |
|---|---|---|---|---|
| **Cloudflare Pages** | **No** | Unlimited static bandwidth, 500 builds/mo, 20,000 files (max 25 MiB/file) | Always-on global CDN (0ms cold start) | Ideal for `client/dist` (~400 KB gzipped). |
| **Render Free Web Service** | **No** | **512 MB RAM**, 0.1 CPU, 5 GB/mo outbound bandwidth, **ephemeral disk** | Spins down after **15 min** inactivity (30–50s cold start) | 512 MB RAM is tight for headless Chromium; ephemeral disk wipes `./storage/` on restart/sleep. |
| **Neon Free PostgreSQL** | **No** | **1 GB storage/project**, 100 CU-hours/mo, 10 branches | Scales to zero after **5 min** inactivity (wakes on query) | Durable forever (no 30-day expiry). Easily holds tens of thousands of charts & customers. |
| **Cloudflare R2** | **Yes (REJECTED)** | 10 GB/mo | N/A | **Excluded** — requires credit card for activation. |
| **Supabase Storage (Optional)** | **No** | 1 GB storage, 5 GB/mo egress | Pauses after 7 days inactivity | Cardless alternative if off-site blob storage is needed. |

---

## 2. Dependency & Runtime Compatibility Audit
- **Pure JS/TS Runtime Dependencies (`VERIFIED`):** `express`, `astronomy-engine`, `bcryptjs`, `jsonwebtoken`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `morgan` — all architecture/OS-independent.
- **Prisma (`@prisma/client@6.19.3`):** Supports Render Linux x64 (`debian-openssl-3.0.x`) out of the box.
- **PDF Engine (`puppeteer-core@25.19.0`) (`NEEDS ADJUSTMENT`):** Render Free does not include Chrome by default and has a **512 MB RAM** ceiling. Must either use `@sparticuz/chromium` with low-memory flags (`--single-process --no-zygote --disable-dev-shm-usage`) or add a lightweight pure-JS PDF generator fallback (`pdfkit`) so PDF generation never OOMs a 512 MB container.
