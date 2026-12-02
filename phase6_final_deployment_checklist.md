# VAKYA ASTRO – Phase 6 Final Deployment Checklist & Cost Breakdown

**Date:** 2026-12-02  
**Status:** Staging Verified – Awaiting Public Production Approval

---

## 1. Pre-Cutover Deployment Checklist

- [x] **Reviewed PostgreSQL Migrations:** `npx prisma migrate deploy --schema=prisma/postgres/schema.prisma` (`20261202000000_init`)
- [x] **Idempotent Seed Verified:** `npm run db:seed` (preserves existing Owner & customer records)
- [x] **Staging E2E Verified:** HTTPS, CORS, CSRF, Auth, 8-Role RBAC, Vakya Panchangam, Jathagam, PDF single-use `?ticket=`
- [x] **Encrypted Backup & Isolated Restore Verified:** `deploy/pg_encrypted_backup_verify.mjs` + `deploy/pg_backup_and_verify.sh`
- [x] **Health & Disk Monitoring Verified:** `GET /api/health/ready` + `deploy/health_monitor.mjs`
- [ ] **Provision Production VPS & Domain DNS:** Ubuntu 24.04 LTS + `A` record pointing to VPS IP (`PENDING` approval)
- [ ] **Configure Production `server/.env` (`chmod 600`):** Set `DATABASE_URL`, `JWT_SECRET`, `BACKUP_ENCRYPTION_KEY`, `ALLOWED_ORIGINS`, `PROKERALA_*`, `RESEND_API_KEY`, and active `GEMINI_API_KEY` / `OPENAI_API_KEY` (`BLOCKED` until supplied on server)
- [ ] **Start Production Services:** `systemctl enable --now postgresql caddy vakya-astro` + nightly cron for `pg_encrypted_backup_verify.mjs`

---

## 2. Actual Infrastructure Cost Estimate (Monthly)

| Component | Recommended Provider / Tier | Monthly Cost (USD) | Monthly Cost (INR approx.) |
|---|---|---|---|
| **VPS (2 vCPU, 4 GB RAM, 80 GB NVMe)** | DigitalOcean / Hetzner / AWS Lightsail (`ap-south-1` / Singapore) | \$12 – \$24 | ₹1,000 – ₹2,000 |
| **PostgreSQL 16** | Self-hosted on VPS (or Managed DB +\$15) | \$0 (or \$15) | ₹0 (or ₹1,250) |
| **Off-Site Encrypted Backup Storage** | Cloudflare R2 / Backblaze B2 (50–100 GB) | \$0 – \$2 | ₹0 – ₹170 |
| **Domain + DNS** | `.com`/`.in` + Cloudflare Free DNS | ~\$1 | ~₹85 |
| **Transactional Email (Resend)** | Free (3,000 emails/mo) / Pro | \$0 – \$20 | ₹0 – ₹1,700 |
| **External APIs (Prokerala / AI)** | Usage-based (Prokerala active; AI optional) | \$5 – \$25 | ₹420 – ₹2,100 |
| **Total Estimated Monthly Cost** | **VPS + Self-Hosted PG16** | **~\$18 – \$52 / mo** | **~₹1,500 – ₹4,350 / mo** |
