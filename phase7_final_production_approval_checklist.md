# VAKYA ASTRO – Phase 7 Final Production Approval Checklist

**Date:** 2026-12-02  
**Current State:** Prepared & Staging-Verified (**NOT publicly deployed; NOT pushed to GitHub**)

---

## 1. Final Status Matrix (`VERIFIED` / `BLOCKED` / `PENDING`)

| # | Requirement | Classification | Notes |
|---|---|---|---|
| 1 | **VPS Provisioning & Hardening Script** | `PENDING` | [vps_provision_and_harden.sh](file:///e:/Vakya%20Panchangam/deploy/vps_provision_and_harden.sh) ready; awaiting VPS & cutover approval. |
| 2 | **Domain DNS & Production Caddy HTTPS** | `PENDING` | [Caddyfile.prod](file:///e:/Vakya%20Panchangam/deploy/Caddyfile.prod) validated; DNS cutover held per Phase 7 rules. |
| 3 | **Server-Side Environment Secrets** | `VERIFIED` (Local/Template) / `PENDING` (VPS `.env`) | [.env.example](file:///e:/Vakya%20Panchangam/.env.example) complete; `chmod 600` enforced in provisioning script. |
| 4 | **Prokerala Credential Rotation** | `PENDING` | Rotate client credentials in Prokerala Console directly onto production VPS `.env` before launch. |
| 5 | **Live Gemini / OpenAI & Resend Email** | `BLOCKED` | Gemini (`404`), OpenAI (`429`), Resend (no key). Supply valid keys on production VPS. |
| 6 | **Reviewed Prisma Migrations (`prisma migrate deploy`)** | `VERIFIED` | Verified on PostgreSQL 16.6 staging (`20261202000000_init`). |
| 7 | **Idempotent Seeding** | `VERIFIED` | Verified Owner & customer preservation on re-seed. |
| 8 | **Encrypted Backups & Isolated Restore** | `VERIFIED` (Local/PG16) / `PENDING` (Off-site S3/R2) | [pg_encrypted_backup_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/pg_encrypted_backup_verify.mjs) verified AES-256-GCM + `pg_restore`. |
| 9 | **Documented Rollback Procedure** | `VERIFIED` | Documented in [phase7_backup_rollback_report.md](file:///e:/Vakya%20Panchangam/phase7_backup_rollback_report.md). |
| 10 | **Production-Domain Smoke Test Suite** | `VERIFIED` (Staging) / `PENDING` (Public Domain) | [prod_smoke_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/prod_smoke_verify.mjs) ready for post-cutover run. |
| 11 | **Native Vakya Primary + Drik/Prokerala Separate** | `VERIFIED` | Preserved intact; `npm run build` (`exit 0`) & `npm test` (`6` files, `30` tests). |
| 12 | **Secret Hygiene (Frontend, Logs, Git, Reports)** | `VERIFIED` | `0` secrets in `client/dist`, Git, or reports. |

---

## 2. Explicit Approval Gate
Please confirm explicit approval to:
1. Provision the production VPS & PostgreSQL 16 instance.
2. Rotate Prokerala credentials and configure Resend / active AI keys directly in the VPS `/opt/vakya-astro/server/.env`.
3. Switch public DNS to the VPS and run [prod_smoke_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/prod_smoke_verify.mjs) on the live domain.
