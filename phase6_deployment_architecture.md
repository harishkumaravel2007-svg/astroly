# VAKYA ASTRO – Phase 6 Production Deployment Architecture

**Date:** 2026-12-02  
**Status:** Pre-Deployment Blueprint (Not Yet Deployed Publicly)

---

## 1. Proposed Production Infrastructure Stack

| Component | Recommended Option | Classification | Details & Config |
|---|---|---|---|
| **Compute Server (VPS)** | Ubuntu 24.04 LTS VPS (2 vCPU, 4 GB RAM, 80 GB NVMe SSD — e.g., DigitalOcean / Hetzner / AWS Lightsail in Mumbai `ap-south-1` or Singapore) | `PENDING` | Hosts Node.js 22/24, Caddy 2, Chromium (for Puppeteer PDF), and app storage. |
| **Database** | **PostgreSQL 16** (Managed DB or dedicated local/containerized PostgreSQL 16 with NVMe + automated snapshots) | `VERIFIED` (Schema & migration tested on PG 16.6) / `PENDING` (Cloud provisioning) | [schema.postgres.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.postgres.prisma), [docker-compose.yml](file:///e:/Vakya%20Panchangam/docker-compose.yml). |
| **Reverse Proxy & Public HTTPS** | **Caddy 2** (`v2.11.9+`) with automatic Let's Encrypt TLS 1.3 + HSTS | `VERIFIED` ([Caddyfile.prod](file:///e:/Vakya%20Panchangam/deploy/Caddyfile.prod) validated) / `PENDING` (Public DNS cutover) | Terminates TLS on `:443`, redirects HTTP→HTTPS, proxies to `127.0.0.1:4000` with `/api/health` active check. |
| **Process Management** | **systemd** ([vakya-astro.service](file:///e:/Vakya%20Panchangam/deploy/vakya-astro.service)) or **PM2** ([ecosystem.config.cjs](file:///e:/Vakya%20Panchangam/deploy/ecosystem.config.cjs)) | `VERIFIED` (Config prepared) / `PENDING` (Server install) | `Restart=always`, `RestartSec=5`, `KillSignal=SIGTERM`, `NODE_ENV=production`. |
| **Persistent Encrypted Backup Storage** | Local `/var/backups/vakya-astro` + Off-site S3-compatible bucket (Backblaze B2 / Cloudflare R2 / AWS S3 Mumbai) | `VERIFIED` (AES-256-GCM + `pg_dump` verified) / `PENDING` (Off-site bucket credentials) | Nightly `pg_dump -Fc` + AES-256-GCM app snapshots. |
| **Environment Template** | [.env.example](file:///e:/Vakya%20Panchangam/.env.example) | `VERIFIED` | Includes DB, JWT, `BACKUP_ENCRYPTION_KEY`, `ALLOWED_ORIGINS`, Prokerala, AI, and Email variables. |

---

## 2. Estimated Monthly Recurring Costs (INR / USD)

| Item | Tier / Spec | Estimated Monthly Cost |
|---|---|---|
| **Production VPS (Mumbai/Singapore)** | 2 vCPU, 4 GB RAM, 80 GB NVMe | \$12 – \$24 / mo (₹1,000 – ₹2,000) |
| **Managed PostgreSQL 16** *(Optional vs self-hosted on VPS)* | 1 vCPU, 1–2 GB RAM, automated backups | \$0 (self-hosted on VPS) or \$15 / mo (managed) |
| **Off-Site Backup Object Storage** | 50–100 GB (Cloudflare R2 / Backblaze B2) | \$0 – \$2 / mo (₹0 – ₹170) |
| **Domain & DNS** | `.com` / `.in` + Cloudflare Free DNS | ~\$1 / mo (\$12/yr) |
| **Transactional Email (Resend)** | Free tier (3,000 emails/mo) or Pro | \$0 – \$20 / mo |
| **Prokerala / Gemini / OpenAI APIs** | Usage-based (Prokerala active; AI optional) | Usage-based (\$5 – \$25 / mo depending on volume) |
| **Total Estimated Baseline** | **Self-hosted PG16 on VPS** / **Managed PG16** | **~\$13–\$27/mo** (self-hosted DB) or **~\$28–\$42/mo** (managed DB) |

---

## 3. Step-by-Step Deployment Plan (Awaiting Approval)
1. Provision Ubuntu 24.04 VPS + point domain `A` record (`astro.yourdomain.com`) to server IP.
2. Install Node.js 22/24, PostgreSQL 16, Caddy 2, and Chromium (`chromium-browser`).
3. Deploy application build, set production `server/.env`, and run `npx prisma migrate deploy --schema=prisma/postgres/schema.prisma && npm run db:seed`.
4. Enable `vakya-astro.service` (systemd) and `Caddyfile.prod` (`systemctl enable --now caddy vakya-astro`).
5. Schedule nightly cron for [pg_backup_and_verify.sh](file:///e:/Vakya%20Panchangam/deploy/pg_backup_and_verify.sh) and 5-minute check for [health_monitor.mjs](file:///e:/Vakya%20Panchangam/deploy/health_monitor.mjs).
