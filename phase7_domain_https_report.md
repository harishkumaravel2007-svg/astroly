# VAKYA ASTRO – Phase 7 Domain & Production HTTPS Report

**Date:** 2026-12-02  
**Production Caddy Config:** [Caddyfile.prod](file:///e:/Vakya%20Panchangam/deploy/Caddyfile.prod)  
**Post-Cutover Smoke Suite:** [prod_smoke_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/prod_smoke_verify.mjs)

---

## 1. Domain & HTTPS Readiness

| Item | Classification | Evidence / Action |
|---|---|---|
| **Caddy 2 Production Configuration** | `VERIFIED` | `caddy validate --config deploy/Caddyfile.prod` passed (`Valid configuration`); includes automatic Let's Encrypt TLS, HSTS (`max-age=31536000; includeSubDomains; preload`), security headers, and `/api/health` upstream probe. |
| **Reverse Proxy Trust & Secure Cookies** | `VERIFIED` | `app.set('trust proxy', 1)` enabled in [app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts); `Secure; SameSite=Lax` cookies verified behind Caddy HTTPS in staging. |
| **Public DNS `A`/`AAAA` Cutover** | `PENDING` | Explicitly held per Phase 7 restrictions ("Do not switch public DNS to the production server"). |
| **Production-Domain Live Smoke Test** | `PENDING` | [prod_smoke_verify.mjs](file:///e:/Vakya%20Panchangam/deploy/prod_smoke_verify.mjs) prepared to test live domain HTTPS, CORS, CSRF, RBAC, Vakya Panchangam, and customer CRUD immediately after cutover approval. |
