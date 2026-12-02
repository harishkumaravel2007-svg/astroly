# VAKYA ASTRO – Phase 6 Staging Verification Report

**Date:** 2026-12-02  
**Staging Environment:** Isolated PostgreSQL 16.6 (`vakya_astro_staging`) + Express `NODE_ENV=production` (`:4001`) + Caddy 2 HTTPS (`https://localhost:8444`)

---

## 1. Mandatory Safeguards Verification

| # | Safeguard | Classification | Evidence |
|---|---|---|---|
| 1 | **Reviewed Prisma Migrations (`prisma migrate deploy`)** | `VERIFIED` | Created [migration.sql](file:///e:/Vakya%20Panchangam/server/prisma/postgres/migrations/20261202000000_init/migration.sql) + [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/postgres/schema.prisma); `npx prisma migrate deploy` applied `20261202000000_init` cleanly on `vakya_astro_staging`. |
| 2 | **Idempotent Production Seeding** | `VERIFIED` | Hardened [seed.ts](file:///e:/Vakya%20Panchangam/server/src/prisma/seed.ts) (`existingUsersCount === 0` guard); staging test proved Owner name & customer records are never overwritten on re-seed (`ownerPreserved: true, customersUnchanged: true`). |
| 3 | **Isolated Staging Environment** | `VERIFIED` | Separate `vakya_astro_staging` DB, `server/storage_staging`, port `4001`, and [Caddyfile.staging](file:///e:/Vakya%20Panchangam/deploy/Caddyfile.staging) on `:8444`. |
| 4 | **Staging E2E & Regression Testing** | `VERIFIED` | Over HTTPS `https://localhost:8444`: `/api/health` (`200`), `/api/health/ready` (`200`, `db: "connected"`), Native Vakya Panchangam (`200`), Customer CRUD (`201`/`200`), Jathagam (`200`), PDF (`201`). |
| 5 | **Encrypted PG Backup & Isolated Restore** | `VERIFIED` | [pg_encrypted_backup_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/pg_encrypted_backup_verify.mjs) produced AES-256-GCM `.dump.enc.json` (`107,652` bytes), verified SHA-256 checksum, and restored via `pg_restore` into `vakya_astro_staging_restore_verify_*` (`3` users, `2` customers, `2` charts). |
| 6 | **DB & App Rollback Procedures** | `VERIFIED` | Documented in [phase6_backup_and_recovery_report.md](file:///e:/Vakya%20Panchangam/phase6_backup_and_recovery_report.md). |
| 7 | **Server-Side Environment Secrets** | `VERIFIED` | `server/.env` (untracked in Git) + [vakya-astro.service](file:///e:/Vakya%20Panchangam/deploy/vakya-astro.service) `EnvironmentFile`; `0` secrets in `client/dist/assets/*.js`. |
| 8 | **HTTPS, CORS, CSRF, Auth, RBAC & PDF Tickets** | `VERIFIED` (Staging HTTPS) / `PENDING` (Public Domain DNS) | Staging HTTPS verified HSTS, `Secure; SameSite=Lax` cookie, CORS allowlist/reject, CSRF `403`/`200`, RBAC `403`/`200`, single-use PDF `?ticket=` (`200` once, `401` on reuse). Public DNS awaiting production approval. |
| 9 | **Scheduled Backups, Health Monitor & Alerts** | `VERIFIED` | [health_monitor.mjs](file:///e:/Vakya%20Panchangam/deploy/health_monitor.mjs) returned `status: "OK"` (`db: "connected"`, `freePct: 89.71`); `startBackupScheduler()` & missing-key failure alerts verified. |
| 10 | **Final Checklist & Actual Cost Breakdown** | `VERIFIED` | Provided in [phase6_final_deployment_checklist.md](file:///e:/Vakya%20Panchangam/phase6_final_deployment_checklist.md). |
