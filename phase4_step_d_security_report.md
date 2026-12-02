# Phase 4 – Step D: Security Hardening Report

**Date:** 2026-12-01  
**Build & Test Verification:** `npm run build` PASSED | `npm test` PASSED (`6` test files, `30` tests passed)

---

## Status Classification

- **`COMPLETED_AND_VERIFIED`:**
  - **Helmet Security Headers & CSP ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)):** Enabled explicit CSP (`default-src 'self'`, `script-src 'self'`, `frame-ancestors 'none'`) and `X-Content-Type-Options: nosniff` (verified in `stepD.test.ts`).
  - **Strict CORS Allowlist ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)):** Enforced `ALLOWED_ORIGINS` / `FRONTEND_URL`; verified `http://localhost:5173` allowed and `https://evil-domain.example` rejected.
  - **CSRF Double-Submit Protection ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)):** Added `GET /api/auth/csrf-token` and state-changing `Cookie` vs `x-csrf-token` validation (`403` when missing/mismatched, `200` when matched).
  - **Rate Limiting:** Applied `apiRateLimiter` on `/api/*`, `loginRateLimiter` on `/api/auth/login`, and `recoveryRateLimiter` on recovery/invitation routes.
  - **Production Secret Validation ([securityService.ts](file:///e:/Vakya%20Panchangam/server/src/services/securityService.ts)):** `validateProductionSecrets()` throws on startup if `NODE_ENV=production` and `JWT_SECRET` or `BACKUP_ENCRYPTION_KEY` is missing.
  - **RBAC & Audit Logging:** Verified `OPERATOR` blocked (`403`) on encrypted backup and license administration; sensitive actions recorded in `AuditLog`.
- **`IMPLEMENTED_BUT_NOT_FULLY_VERIFIED`:**
  - **HTTPS / TLS Termination:** Express sets `Secure` cookies when `NODE_ENV=production`, but TLS reverse proxy (Nginx/Caddy) is not running on local Windows dev.
- **`PENDING`:**
  - **Step E & Final Enterprise Reports** (held pending approval).
- **`BLOCKED`:**
  - **Transitive Dependency Advisories (`npm audit --omit=dev`):**
    1. `puppeteer-core` (`19.8.4–25.12.0`) pulls `basic-ftp <=6.2.3`, `extract-zip *`, `zod <4.6.6` (via `chromium-bidi`). Fix requires `puppeteer-core@25.19.0` (breaking change). *Mitigation:* `puppeteer-core` is only used server-side with local HTML templates, never fetching untrusted FTP/ZIP archives.
    2. `prisma` pulls `deepmerge-ts <8.0.0` and `effect <=3.22.0` via `@prisma/config`. *Mitigation:* CLI/build-time tool only.
- **`SECURITY_RISK`:**
  - Local dev runs over HTTP (`http://localhost:5173`); deploy behind HTTPS in production.
