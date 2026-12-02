# VAKYA ASTRO – Phase 5 Dependency Security Report

**Date:** 2026-12-02  
**Baseline (`Phase 4`):** `13` High (`0` Critical, `0` Moderate, `0` Low) in `npm audit --omit=dev`  
**Post-Remediation (`Phase 5`):** `4` High (`0` Critical, `0` Moderate, `0` Low) in `npm audit --omit=dev`

---

## 1. Incremental Upgrade Log

| Dependency Group | Change Applied | Advisories Resolved | Regression Result | Classification |
|---|---|---|---|---|
| **`puppeteer-core`** | `^24.4.0` → `25.19.0` (`server/package.json`) | **8 High** (`puppeteer-core`, `@puppeteer/browsers`, `basic-ftp`, `chromium-bidi`, `extract-zip`, `get-uri`, `pac-proxy-agent`, `proxy-agent`) | `npm run build` (`0`), `npm test` (`6` files, `30` tests passed, including live Puppeteer PDF generation) | `COMPLETED_AND_VERIFIED` |
| **`zod`** | `^3.24.2` → `4.6.7` (`server/package.json`) | **1 High** (`zod` `GHSA-mrhx-c7xc-m3w5`) | `npm run build` (`0`), `npm test` (`6` files, `30` tests passed) | `COMPLETED_AND_VERIFIED` |
| **`prisma` CLI** | Kept at `6.19.3` (no forced major upgrade to Prisma 7/8) | **4 High** (`prisma`, `@prisma/config`, `deepmerge-ts`, `effect`) | Avoided breaking `schema.prisma` `url = env("DATABASE_URL")` / ORM major changes | `PENDING` (Low/No Runtime Risk) |

---

## 2. Unresolved Advisories & Actual Production Exposure

| Package | Direct? | Vulnerable Range | Actual Production Exposure | Classification |
|---|---|---|---|---|
| `prisma` (`6.19.3`) | Direct (`devDependencies` in `server/package.json`) | `6.13.0-dev.1 - 7.10.0` | **None at runtime.** `prisma` is a CLI/migration tool only; `server/src/` imports `@prisma/client` at runtime, never `prisma` or `@prisma/config`. | `PENDING` |
| `@prisma/config` | Transitive (via `prisma`) | `>=6.13.0-dev.1` | **None at runtime.** Loaded only by `prisma` CLI during migrations/generate. | `PENDING` |
| `deepmerge-ts` | Transitive (via `@prisma/config`) | `<8.0.0` | **None at runtime.** Only used by `prisma` CLI config loading; untrusted user payloads cannot reach it. | `PENDING` |
| `effect` | Transitive (via `@prisma/config`) | `<=3.22.0` | **None at runtime.** Only used by `prisma` CLI config loading. | `PENDING` |
