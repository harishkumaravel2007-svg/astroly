# VAKYA ASTRO – Zero-Budget Security Verification Report

**Date:** 2026-12-02

---

## 1. Security Verification Matrix

| Control | Classification | Evidence |
|---|---|---|
| **Same-Origin Proxy & Exact CORS Allowlist** | `VERIFIED` | Cloudflare Pages Functions (`client/functions/`) keep `/api/*` and `/storage/*` same-origin; direct cross-origin mode enforces exact `ALLOWED_ORIGINS` (`credentials: true`, never `*`). |
| **Cross-Origin `SameSite=None; Secure` & CSRF** | `VERIFIED` | `zeroBudget.test.ts` verified `SameSite=None; Secure` cookie emission when `CROSS_SITE_COOKIES=true` and `403`/`200` CSRF enforcement. |
| **PDF Download Ticket Security & DB Regeneration** | `VERIFIED` | Single-use 60s `?ticket=` required; `zeroBudget.test.ts` verified PDF regeneration from DB after local file deletion (`200`, `application/pdf`). |
| **Owner-Only Encrypted Backup Export** | `VERIFIED` | `zeroBudget.test.ts` verified `OPERATOR` receives `403`, `OWNER` receives `200` AES-256-GCM `.enc.json` (`ciphertextHex` present, `data` plaintext absent, `AuditLog` recorded). |
| **Frontend Bundle Secret Hygiene** | `VERIFIED` | `VITE_API_BASE_URL` contains only the public backend origin; zero backend secrets in `client/dist`. |
