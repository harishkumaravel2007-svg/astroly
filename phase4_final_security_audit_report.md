# VAKYA ASTRO – Phase 4 Final Security Audit Report

**Date:** 2026-12-01  
**Build & Test Commands:** `npm run build` (exit `0`), `npm test` (`6` test files, `30` tests passed), `npm audit --omit=dev --json`

---

## 1. Security Controls Status

| Control | Classification | Evidence |
|---|---|---|
| **Session-Backed JWT (`jti` + `UserSession`)** | `COMPLETED_AND_VERIFIED` | `auth.ts`, `authSecurity.test.ts` (logout, logout-all, session list, revoke, expired session rejected `401`). |
| **Account Lockout & Rate Limiting** | `COMPLETED_AND_VERIFIED` | `express-rate-limit` on `/api`, `/api/auth/login`, `/api/auth/forgot-password`; 5 failed logins lock for 15m (`423`). |
| **Strong Password Policy & History** | `COMPLETED_AND_VERIFIED` | ≥12 chars + upper/lower/digit/special; blocks reuse of last 5 passwords (`PasswordHistory`). |
| **Password Recovery (OTP + Single-Use Reset)** | `COMPLETED_AND_VERIFIED` | Generic responses, SHA-256 hashed OTP (3-per-15m resend, 5 attempts), single-use `PasswordResetToken`. |
| **Optional TOTP 2FA** | `COMPLETED_AND_VERIFIED` | Pure-Node RFC 6238 TOTP + 8 hashed recovery codes (`authSecurity.test.ts`). |
| **8-Role Granular RBAC & Anti-Escalation** | `COMPLETED_AND_VERIFIED` | 8 roles + `ADMINISTRATOR`, 20 permissions, `UserPermissionOverride`, last-`OWNER` protection (`rbacEmployee.test.ts`). |
| **Protected PDF Download Tickets** | `COMPLETED_AND_VERIFIED` | Long-lived JWTs rejected in URL (`401`); `/api/reports/pdf-ticket` issues 60s single-use `?ticket=`. |
| **Helmet CSP, Strict CORS & CSRF** | `COMPLETED_AND_VERIFIED` | Verified in `stepD.test.ts`: CSP headers, `ALLOWED_ORIGINS` allowlist, CSRF `403` when cookie present without `x-csrf-token`. |
| **Production Secret Validation** | `COMPLETED_AND_VERIFIED` | `validateProductionSecrets()` throws on startup if `JWT_SECRET` or `BACKUP_ENCRYPTION_KEY` is missing in production. |
| **TLS / HTTPS Reverse Proxy** | `IMPLEMENTED_BUT_NOT_FULLY_VERIFIED` | `Secure` cookie flag enabled in `NODE_ENV=production`; local dev runs HTTP behind `localhost`. |
| **Live Email Delivery for OTP/Invites** | `BLOCKED` | `RESEND_API_KEY` / `EMAIL_WEBHOOK_URL` not configured (`emailDelivery: 'BLOCKED'`). |

---

## 2. Dependency Vulnerability Audit (`npm audit --omit=dev`)

**Total:** `13` High, `0` Critical, `0` Moderate, `0` Low

| Package | Direct? | Vulnerable Range | Fix / Breaking? | Risk & Mitigation |
|---|---|---|---|---|
| `puppeteer-core` | Direct | `19.8.4 - 25.12.0` | `25.19.0` (`isSemVerMajor: true`) | Server-side local HTML→PDF only; does not fetch untrusted FTP/ZIP URLs. |
| `@puppeteer/browsers` | Transitive | `<=2.13.2` | Via `puppeteer-core@25.19.0` (breaking) | Transitive under `puppeteer-core`. |
| `basic-ftp` | Transitive | `<=6.2.3` | Via `puppeteer-core@25.19.0` (breaking) | FTP client not invoked by VAKYA ASTRO. |
| `get-uri` | Transitive | `5.0.0 - 8.0.1` | Via `puppeteer-core@25.19.0` (breaking) | Transitive under `puppeteer-core`. |
| `pac-proxy-agent` | Transitive | `6.0.0 - 9.1.0` | Via `puppeteer-core@25.19.0` (breaking) | Transitive under `puppeteer-core`. |
| `proxy-agent` | Transitive | `6.0.0 - 8.0.2` | Via `puppeteer-core@25.19.0` (breaking) | Transitive under `puppeteer-core`. |
| `extract-zip` | Transitive | `*` | Via `puppeteer-core@25.19.0` (breaking) | ZIP extraction not invoked by VAKYA ASTRO. |
| `chromium-bidi` | Transitive | `0.5.13 - 157.0.8081-0` | Via `puppeteer-core@25.19.0` (breaking) | Transitive under `puppeteer-core`. |
| `zod` | Direct | `<4.6.6` | `4.6.7` (`isSemVerMajor: true`) | Zod v4 is a major breaking API change; input payloads bounded by Express `5mb` JSON limit. |
| `prisma` | Direct | `6.13.0-dev.1 - 8.1.0-dev.4` | Non-breaking `npm audit fix` | CLI/migration tool only, not exposed to runtime user requests. |
| `@prisma/config` | Transitive | `>=6.13.0-dev.1` | Via `prisma` | CLI/build-time only. |
| `deepmerge-ts` | Transitive | `<8.0.0` | Via `prisma` | CLI/build-time only. |
| `effect` | Transitive | `<=3.22.0` | Via `prisma` | CLI/build-time only. |
