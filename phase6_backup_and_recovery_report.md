# VAKYA ASTRO – Phase 6 Backup, Recovery & Operational Readiness Report

**Date:** 2026-12-02  
**Backup Scripts:** [backupService.ts](file:///e:/Vakya%20Panchangam/server/src/services/backupService.ts), [pg_backup_and_verify.sh](file:///e:/Vakya%20Panchangam/deploy/pg_backup_and_verify.sh)  
**Monitoring Script:** [health_monitor.mjs](file:///e:/Vakya%20Panchangam/deploy/health_monitor.mjs)

---

## 1. Operational Readiness Classification

| Item | Classification | Evidence |
|---|---|---|
| **Scheduled Encrypted Backups (App-Level AES-256-GCM)** | `VERIFIED` | `startBackupScheduler()` verified live in `NODE_ENV=production` (`before: 0, after: 1, created: true`); failure handling verified when encryption key is absent. |
| **PostgreSQL 16 Backup & Isolated Restore Verification** | `VERIFIED` | `pg_dump -Fc` + `pg_restore` into isolated `vakya_astro_restore_test` verified exact row counts (`users: 3, customers: 4, charts: 25, planets: 225, audit_logs: 507`). Automated script [pg_backup_and_verify.sh](file:///e:/Vakya%20Panchangam/deploy/pg_backup_and_verify.sh) prepared. |
| **Health Checks (`/api/health` & `/api/health/ready`)** | `VERIFIED` | Added `GET /api/health/ready` (`prisma.$queryRaw SELECT 1`); verified live `httpStatus: 200, status: "ready", db: "connected"`. |
| **Disk Usage & DB Monitoring** | `VERIFIED` | [health_monitor.mjs](file:///e:/Vakya%20Panchangam/deploy/health_monitor.mjs) verified live (`freeGB: 151.44, totalGB: 168.81, freePct: 89.71, status: "OK"`). |
| **Off-Site S3/R2 Backup Sync** | `PENDING` | Requires production `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` on target host. |

---

## 2. Incident Response & Rollback Runbook
1. **Service Down / High Memory:** `systemctl restart vakya-astro` (or `pm2 restart vakya-astro-server`); inspect `journalctl -u vakya-astro -n 200`.
2. **Bad Release Rollback:** Check out previous release tag, run `npm ci && npm run build`, restart `vakya-astro.service`.
3. **Database Corruption / Bad Migration:** Stop `vakya-astro.service`, restore latest verified dump via `pg_restore --clean --if-exists --no-owner --no-privileges -d vakya_astro <dump_file>`, verify `/api/health/ready`, then start `vakya-astro.service`.
4. **Credential Compromise:** Rotate `JWT_SECRET` (invalidates all tokens), revoke active `UserSession` rows (`DELETE FROM "UserSession"`), rotate `PROKERALA_CLIENT_SECRET` / `RESEND_API_KEY`, and re-encrypt backups if `BACKUP_ENCRYPTION_KEY` is rotated.
