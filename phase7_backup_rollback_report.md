# VAKYA ASTRO – Phase 7 Backup, Migration & Rollback Report

**Date:** 2026-12-02  
**Migrations:** [migration.sql](file:///e:/Vakya%20Panchangam/server/prisma/postgres/migrations/20261202000000_init/migration.sql) ([schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/postgres/schema.prisma))  
**Encrypted Backup Script:** [pg_encrypted_backup_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/pg_encrypted_backup_verify.mjs)

---

## 1. Database, Migration & Backup Readiness

| Item | Classification | Evidence |
|---|---|---|
| **Reviewed Prisma Migrations (`prisma migrate deploy`)** | `VERIFIED` | `20261202000000_init` applied cleanly via `npx prisma migrate deploy` on staging PostgreSQL 16.6 (`vakya_astro_staging`). |
| **Idempotent Production Seeding** | `VERIFIED` | [seed.ts](file:///e:/Vakya%20Panchangam/server/src/prisma/seed.ts) preserves existing Owner & customer records across re-runs (`ownerPreserved: true, customersUnchanged: true`). |
| **Encrypted PostgreSQL Backup & Isolated Restore** | `VERIFIED` | AES-256-GCM `.dump.enc.json` (`107,652` bytes) created, SHA-256 verified, and restored via `pg_restore` into `vakya_astro_staging_restore_verify_*` (`3` users, `2` customers, `2` charts). |
| **Off-Site S3/R2 Sync** | `PENDING` | Configure `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` on production VPS for nightly off-site upload. |
| **Documented Rollback Procedure** | `VERIFIED` | See Section 2 below. |

---

## 2. Production Rollback Procedure
1. **Application Rollback:** `git checkout <previous-tag>` (or restore previous `/opt/vakya-astro/dist` release), `npm ci --omit=dev && npm run build`, `systemctl restart vakya-astro`.
2. **Database Rollback:** Stop `vakya-astro.service`, decrypt pre-cutover `.dump.enc.json`, run `pg_restore --clean --if-exists --no-owner --no-privileges -d vakya_astro <dump_file>`, verify `GET /api/health/ready` (`200`), then start `vakya-astro.service`.
3. **DNS Rollback:** Point domain `A` record back to maintenance/previous IP in DNS with low TTL (`60s`).
