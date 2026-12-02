# VAKYA ASTRO – Phase 6 Production Security Report

**Date:** 2026-12-02  
**Build & Test Verification:** `npm run build` (`exit 0`), `npm test` (`6` test files, `30` tests passed)

---

## 1. Security Controls Classification

| Control | Classification | Evidence |
|---|---|---|
| **Production Secrets (`JWT_SECRET`, `BACKUP_ENCRYPTION_KEY`)** | `VERIFIED` | Both configured (`>= 64` chars) in local `server/.env`; `validateProductionSecrets()` enforces startup rejection if missing/short in `NODE_ENV=production`. |
| **Strict CORS Allowlist** | `VERIFIED` | Configured via `ALLOWED_ORIGINS`; verified `https://localhost:8443` allowed and `https://evil.example.com` rejected (`500`, `ACAO: null`). Update `ALLOWED_ORIGINS` to real domain at cutover. |
| **Secure Cookies, Trust Proxy & CSRF** | `VERIFIED` | `app.set('trust proxy', 1)` enabled; `vakya_csrf` cookie verified with `Secure; SameSite=Lax` over HTTPS; CSRF middleware blocks missing `x-csrf-token` (`403`). |
| **Rate Limits & 8-Role RBAC** | `VERIFIED` | `express-rate-limit` on `/api`, `/api/auth/login`, `/api/auth/forgot-password`; 5-attempt lockout (`423`); 8 roles + `ADMINISTRATOR` + anti-escalation verified in `rbacEmployee.test.ts`. |
| **PDF Download Ticket Security** | `VERIFIED` | Long-lived JWTs rejected in URL (`401`); `/api/reports/pdf-ticket` issues 60s single-use `?ticket=` verified in `authSecurity.test.ts`. |
| **Frontend Bundle & Git Secret Hygiene** | `VERIFIED` | Case-sensitive scan of `client/dist/assets/*.js` found `0` secret hits (`SECRET_HITS_COUNT: 0`). `git ls-files` confirmed `.env`, `server/.env`, `dev.db`, and backups are not tracked in Git. |
| **Remaining npm Advisories (`npm audit --omit=dev`)** | `PENDING` (No Runtime `SECURITY_RISK`) | `4` High (`prisma`, `@prisma/config`, `deepmerge-ts`, `effect`) — all `prisma` CLI/build-time only; `0` Critical/Moderate/Low; `0` runtime exposure in `node dist/index.js`. |
